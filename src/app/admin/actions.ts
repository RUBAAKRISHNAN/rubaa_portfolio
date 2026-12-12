"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AdminAuthError, requireAdmin } from "@/lib/admin/auth";
import type { CollectionKey } from "@/lib/admin/collections";
import { createSessionClient } from "@/lib/supabase/server";
import {
  certificationSchema,
  educationSchema,
  experienceSchema,
  fieldErrors,
  profileSchema,
  projectSchema,
  resumeRegisterSchema,
  settingsSchema,
  skillSchema,
  socialLinkSchema,
} from "@/lib/validation";

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const uuid = z.uuid();

/** Refresh every public page (layout-level) after content changes. */
function refreshPublic() {
  revalidatePath("/", "layout");
}

/** Wraps an action with admin verification and uniform error handling. */
async function guarded<T>(fn: (ctx: Awaited<ReturnType<typeof requireAdmin>>) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    const ctx = await requireAdmin();
    return await fn(ctx);
  } catch (err) {
    if (err instanceof AdminAuthError) return { ok: false, error: "Your session has expired or you are not an administrator. Please sign in again." };
    console.error("[admin action]", err);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

function dbError(error: { message: string; code?: string }): ActionResult<never> {
  if (error.code === "23505") return { ok: false, error: "That value is already in use (must be unique)." };
  if (error.code === "23514") return { ok: false, error: "A value failed a database check. Please review the fields." };
  if (error.code === "42501") return { ok: false, error: "Permission denied." };
  return { ok: false, error: error.message };
}

// =============================================================================
// Auth
// =============================================================================

const signInSchema = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid email")),
  password: z.string().min(1, "Enter your password").max(200),
});

export async function signIn(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { ok: false, error: "Please check the form.", fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createSessionClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured. See docs/SETUP.md." };

  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, error: "Invalid email or password." };

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    await supabase.auth.signOut();
    return { ok: false, error: "This account is not authorized to access the dashboard." };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createSessionClient();
  await supabase?.auth.signOut();
  redirect("/admin/login");
}

// =============================================================================
// Profile & settings (singletons)
// =============================================================================

export async function saveProfile(values: unknown): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };

    const { data: current } = await supabase.from("profiles").select("avatar_path").eq("id", 1).maybeSingle();
    const { error } = await supabase.from("profiles").upsert({ id: 1, ...parsed.data });
    if (error) return dbError(error);

    // Remove the previous photo from storage once the new one is saved.
    if (current?.avatar_path && current.avatar_path !== parsed.data.avatar_path) {
      await supabase.storage.from("media").remove([current.avatar_path]);
    }
    refreshPublic();
    return { ok: true, message: "Profile saved" };
  });
}

export async function saveSettings(values: unknown): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    const parsed = settingsSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    const { error } = await supabase.from("site_settings").upsert({ id: 1, ...parsed.data });
    if (error) return dbError(error);
    refreshPublic();
    return { ok: true, message: "Settings saved" };
  });
}

// =============================================================================
// Projects
// =============================================================================

export async function saveProject(id: string | null, values: unknown): Promise<ActionResult<{ id: string; slug: string }>> {
  return guarded<{ id: string; slug: string }>(async ({ supabase }) => {
    if (id !== null && !uuid.safeParse(id).success) return { ok: false, error: "Invalid project id." };
    const parsed = projectSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    const input = parsed.data;

    if (id) {
      const { data: current } = await supabase.from("projects").select("thumbnail_path").eq("id", id).maybeSingle();
      const { data, error } = await supabase.from("projects").update(input).eq("id", id).select("id, slug").single();
      if (error) return error.code === "23505" ? { ok: false, error: "Slug already used.", fieldErrors: { slug: "Another project already uses this slug" } } : dbError(error);
      if (current?.thumbnail_path && current.thumbnail_path !== input.thumbnail_path) {
        await supabase.storage.from("media").remove([current.thumbnail_path]);
      }
      refreshPublic();
      return { ok: true, message: "Project saved", data };
    }

    // New project goes to the end of the list unless an order was given.
    if (!input.sort_order) {
      const { data: last } = await supabase.from("projects").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
      input.sort_order = (last?.sort_order ?? 0) + 10;
    }
    const { data, error } = await supabase.from("projects").insert(input).select("id, slug").single();
    if (error) return error.code === "23505" ? { ok: false, error: "Slug already used.", fieldErrors: { slug: "Another project already uses this slug" } } : dbError(error);
    refreshPublic();
    return { ok: true, message: "Project created", data };
  });
}

export async function setProjectFlags(id: string, flags: { status?: "draft" | "published"; is_featured?: boolean }): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid id." };
    const patch = z.object({ status: z.enum(["draft", "published"]).optional(), is_featured: z.boolean().optional() }).strict().safeParse(flags);
    if (!patch.success || Object.keys(patch.data).length === 0) return { ok: false, error: "Invalid change." };
    const { error } = await supabase.from("projects").update(patch.data).eq("id", id);
    if (error) return dbError(error);
    refreshPublic();
    const msg = patch.data.status ? (patch.data.status === "published" ? "Project published" : "Project unpublished") : patch.data.is_featured ? "Marked as featured" : "Removed from featured";
    return { ok: true, message: msg };
  });
}

export async function duplicateProject(id: string): Promise<ActionResult<{ id: string }>> {
  return guarded<{ id: string }>(async ({ supabase }) => {
    if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid id." };
    const { data: src, error } = await supabase.from("projects").select("*").eq("id", id).single();
    if (error || !src) return { ok: false, error: "Project not found." };

    const { data: slugs } = await supabase.from("projects").select("slug").like("slug", `${src.slug}-copy%`);
    const taken = new Set((slugs ?? []).map((s: { slug: string }) => s.slug));
    let slug = `${src.slug}-copy`.slice(0, 76);
    for (let n = 2; taken.has(slug); n++) slug = `${src.slug}-copy-${n}`.slice(0, 80);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id: _id, created_at: _c, updated_at: _u, ...rest } = src;
    const { data: copy, error: insertError } = await supabase
      .from("projects")
      // Thumbnail/screenshots are not shared between copies (deleting one would break the other).
      .insert({ ...rest, slug, title: `${src.title} (copy)`.slice(0, 120), status: "draft", is_featured: false, thumbnail_path: null, sort_order: src.sort_order + 1 })
      .select("id")
      .single();
    if (insertError) return dbError(insertError);
    refreshPublic();
    return { ok: true, message: "Project duplicated as a draft", data: { id: copy.id } };
  });
}

export async function deleteProject(id: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid id." };
    const { data: project } = await supabase.from("projects").select("thumbnail_path, project_images(storage_path)").eq("id", id).maybeSingle();
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) return dbError(error);
    const paths = [
      project?.thumbnail_path,
      ...((project?.project_images as Array<{ storage_path: string }> | undefined) ?? []).map((i) => i.storage_path),
    ].filter(Boolean) as string[];
    if (paths.length) await supabase.storage.from("media").remove(paths);
    refreshPublic();
    return { ok: true, message: "Project deleted" };
  });
}

// ----- Screenshots -----------------------------------------------------------

export async function addProjectImage(projectId: string, storagePath: string, alt: string): Promise<ActionResult<{ id: string }>> {
  return guarded<{ id: string }>(async ({ supabase }) => {
    const parsed = z
      .object({ projectId: z.uuid(), storagePath: z.string().regex(/^projects\/[A-Za-z0-9/_.-]+$/), alt: z.string().trim().max(200) })
      .safeParse({ projectId, storagePath, alt });
    if (!parsed.success) return { ok: false, error: "Invalid image." };
    const { data: last } = await supabase
      .from("project_images")
      .select("sort_order")
      .eq("project_id", projectId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data, error } = await supabase
      .from("project_images")
      .insert({ project_id: projectId, storage_path: storagePath, alt: parsed.data.alt, sort_order: (last?.sort_order ?? 0) + 10 })
      .select("id")
      .single();
    if (error) return dbError(error);
    refreshPublic();
    return { ok: true, message: "Screenshot added", data: { id: data.id } };
  });
}

export async function updateProjectImageAlt(id: string, alt: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid id." };
    const { error } = await supabase.from("project_images").update({ alt: String(alt).trim().slice(0, 200) }).eq("id", id);
    if (error) return dbError(error);
    refreshPublic();
    return { ok: true, message: "Caption saved" };
  });
}

export async function deleteProjectImage(id: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid id." };
    const { data: img } = await supabase.from("project_images").select("storage_path").eq("id", id).maybeSingle();
    const { error } = await supabase.from("project_images").delete().eq("id", id);
    if (error) return dbError(error);
    if (img?.storage_path) await supabase.storage.from("media").remove([img.storage_path]);
    refreshPublic();
    return { ok: true, message: "Screenshot removed" };
  });
}

/** Removes an uploaded media object that was never saved (e.g. cancelled form). */
export async function discardUpload(path: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!/^(projects|avatar)\/[A-Za-z0-9/_.-]+$/.test(path)) return { ok: false, error: "Invalid path." };
    // Only delete if nothing references it.
    const [{ count: a }, { count: b }, { count: c }] = await Promise.all([
      supabase.from("projects").select("id", { count: "exact", head: true }).eq("thumbnail_path", path),
      supabase.from("project_images").select("id", { count: "exact", head: true }).eq("storage_path", path),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("avatar_path", path),
    ]);
    if ((a ?? 0) + (b ?? 0) + (c ?? 0) > 0) return { ok: true };
    await supabase.storage.from("media").remove([path]);
    return { ok: true };
  });
}

// =============================================================================
// Ordering (projects, collections, screenshots)
// =============================================================================

const ORDERABLE = ["projects", "project_images", "skills", "education", "experience", "certifications", "social_links"] as const;

export async function moveItem(table: (typeof ORDERABLE)[number], id: string, direction: "up" | "down"): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!ORDERABLE.includes(table) || !uuid.safeParse(id).success || !["up", "down"].includes(direction)) {
      return { ok: false, error: "Invalid request." };
    }
    let query = supabase.from(table).select("id, sort_order").order("sort_order").order("created_at");
    if (table === "project_images") {
      const { data: img } = await supabase.from("project_images").select("project_id").eq("id", id).single();
      if (!img) return { ok: false, error: "Not found." };
      query = query.eq("project_id", img.project_id);
    }
    if (table === "skills") {
      const { data: skill } = await supabase.from("skills").select("category").eq("id", id).single();
      if (!skill) return { ok: false, error: "Not found." };
      query = query.eq("category", skill.category);
    }
    const { data: rows, error } = await query;
    if (error) return dbError(error);
    const list = (rows ?? []) as Array<{ id: string; sort_order: number }>;
    const index = list.findIndex((r) => r.id === id);
    const target = direction === "up" ? index - 1 : index + 1;
    if (index === -1 || target < 0 || target >= list.length) return { ok: true };
    [list[index], list[target]] = [list[target], list[index]];

    // Re-number with gaps of 10 so later inserts can slot in.
    const updates = list.map((row, i) => ({ id: row.id, sort_order: (i + 1) * 10 })).filter((row, i) => list[i].sort_order !== row.sort_order);
    for (const row of updates) {
      const { error: upErr } = await supabase.from(table).update({ sort_order: row.sort_order }).eq("id", row.id);
      if (upErr) return dbError(upErr);
    }
    refreshPublic();
    return { ok: true };
  });
}

// =============================================================================
// Generic collections
// =============================================================================

const COLLECTION_SCHEMAS = {
  skills: skillSchema,
  education: educationSchema,
  experience: experienceSchema,
  certifications: certificationSchema,
  social_links: socialLinkSchema,
} as const;

export async function saveCollectionItem(collection: CollectionKey, id: string | null, values: unknown): Promise<ActionResult<{ id: string }>> {
  return guarded<{ id: string }>(async ({ supabase }) => {
    const schema = COLLECTION_SCHEMAS[collection];
    if (!schema) return { ok: false, error: "Unknown collection." };
    if (id !== null && !uuid.safeParse(id).success) return { ok: false, error: "Invalid id." };
    const parsed = schema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    const input = { ...parsed.data } as Record<string, unknown>;

    if (id) {
      delete input.sort_order;
      const { error } = await supabase.from(collection).update(input).eq("id", id);
      if (error) return dbError(error);
      refreshPublic();
      return { ok: true, message: "Saved", data: { id } };
    }
    const { data: last } = await supabase.from(collection).select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    input.sort_order = (last?.sort_order ?? 0) + 10;
    const { data, error } = await supabase.from(collection).insert(input).select("id").single();
    if (error) return dbError(error);
    refreshPublic();
    return { ok: true, message: "Added", data: { id: data.id } };
  });
}

export async function setCollectionVisibility(collection: CollectionKey, id: string, visible: boolean): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!COLLECTION_SCHEMAS[collection] || !uuid.safeParse(id).success) return { ok: false, error: "Invalid request." };
    const { error } = await supabase.from(collection).update({ is_visible: Boolean(visible) }).eq("id", id);
    if (error) return dbError(error);
    refreshPublic();
    return { ok: true, message: visible ? "Now visible" : "Hidden from site" };
  });
}

export async function deleteCollectionItem(collection: CollectionKey, id: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!COLLECTION_SCHEMAS[collection] || !uuid.safeParse(id).success) return { ok: false, error: "Invalid request." };
    const { error } = await supabase.from(collection).delete().eq("id", id);
    if (error) return dbError(error);
    refreshPublic();
    return { ok: true, message: "Deleted" };
  });
}

// =============================================================================
// Resume
// =============================================================================

export async function registerResume(values: unknown): Promise<ActionResult<{ id: string }>> {
  return guarded<{ id: string }>(async ({ supabase }) => {
    const parsed = resumeRegisterSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "Invalid upload." };
    const { storage_path, file_name, publish } = parsed.data;

    // Verify the uploaded object server-side: it must exist, be ≤10 MB and start with the PDF signature.
    const { data: blob, error: dlError } = await supabase.storage.from("resumes").download(storage_path);
    if (dlError || !blob) return { ok: false, error: "Upload not found. Please try again." };
    const head = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
    const isPdf = String.fromCharCode(...head) === "%PDF-";
    if (!isPdf || blob.size > 10 * 1024 * 1024 || blob.size === 0) {
      await supabase.storage.from("resumes").remove([storage_path]);
      return { ok: false, error: "That file is not a valid PDF (max 10 MB)." };
    }

    const { data, error } = await supabase
      .from("resume_metadata")
      .insert({ storage_path, file_name: file_name.replace(/[^\w\s.()-]/g, "_"), size_bytes: blob.size, mime_type: "application/pdf", is_published: false })
      .select("id")
      .single();
    if (error) {
      await supabase.storage.from("resumes").remove([storage_path]);
      return dbError(error);
    }
    if (publish) {
      const { error: pubErr } = await supabase.rpc("publish_resume", { resume_id: data.id });
      if (pubErr) return dbError(pubErr);
    }
    refreshPublic();
    return { ok: true, message: publish ? "Resume uploaded and published" : "Resume uploaded", data: { id: data.id } };
  });
}

export async function publishResume(id: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid id." };
    const { error } = await supabase.rpc("publish_resume", { resume_id: id });
    if (error) return dbError(error);
    refreshPublic();
    return { ok: true, message: "Resume published — the Download button now serves this file" };
  });
}

export async function unpublishResume(id: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid id." };
    const { error } = await supabase.from("resume_metadata").update({ is_published: false }).eq("id", id);
    if (error) return dbError(error);
    refreshPublic();
    return { ok: true, message: "Resume unpublished — the Download button is hidden" };
  });
}

export async function deleteResume(id: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid id." };
    const { data: row } = await supabase.from("resume_metadata").select("storage_path").eq("id", id).maybeSingle();
    if (!row) return { ok: false, error: "Resume not found." };
    const { error: rmErr } = await supabase.storage.from("resumes").remove([row.storage_path]);
    if (rmErr) return { ok: false, error: `Could not delete file: ${rmErr.message}` };
    const { error } = await supabase.from("resume_metadata").delete().eq("id", id);
    if (error) return dbError(error);
    refreshPublic();
    return { ok: true, message: "Resume deleted" };
  });
}

// =============================================================================
// Contact messages
// =============================================================================

export async function setMessageStatus(id: string, status: "new" | "read" | "archived"): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!uuid.safeParse(id).success || !["new", "read", "archived"].includes(status)) return { ok: false, error: "Invalid request." };
    const { error } = await supabase.from("contact_messages").update({ status }).eq("id", id);
    if (error) return dbError(error);
    revalidatePath("/admin", "layout");
    return { ok: true };
  });
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  return guarded(async ({ supabase }) => {
    if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid id." };
    const { error } = await supabase.from("contact_messages").delete().eq("id", id);
    if (error) return dbError(error);
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Message deleted" };
  });
}
