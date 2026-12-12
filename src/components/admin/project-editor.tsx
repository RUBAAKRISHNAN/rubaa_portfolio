"use client";

import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, ImagePlus, Loader2, Save, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { addProjectImage, deleteProjectImage, moveItem, saveProject, updateProjectImageAlt } from "@/app/admin/actions";
import { IconButton } from "@/components/admin/collection-manager";
import { useFeedback, useResultToast } from "@/components/admin/feedback";
import { SelectField, TagsField, TextField, Toggle } from "@/components/admin/fields";
import { ImageUpload } from "@/components/admin/image-upload";
import { ProjectCover } from "@/components/site/project-cover";
import { mediaUrl } from "@/lib/env";
import { getBrowserClient } from "@/lib/supabase/browser";
import type { Project, ProjectImage } from "@/lib/types";
import { IMAGE_TYPES, imagePath, validateImage } from "@/lib/uploads";
import { slugify } from "@/lib/validation";

type FormState = Omit<Project, "id" | "images" | "created_at" | "updated_at">;

const EMPTY: FormState = {
  slug: "",
  title: "",
  summary: "",
  description: "",
  category: "Full Stack",
  tech_stack: [],
  problem: "",
  solution: "",
  features: [],
  architecture: "",
  challenges: "",
  thumbnail_path: null,
  github_url: "",
  live_url: "",
  period: "",
  status: "draft",
  is_featured: false,
  show_in_journey: false,
  sort_order: 0,
};

const TECH_SUGGESTIONS = ["React", "Next.js", "TypeScript", "JavaScript", "Node.js", "Express", "PostgreSQL", "MySQL", "MongoDB", "Supabase", "Tailwind CSS", "Python", "PyTorch", "Docker", "JWT", "Zod", "Drizzle ORM", "Chrome APIs", "HTML", "CSS"];

export function ProjectEditor({ project, categories }: { project: Project | null; categories: string[] }) {
  const router = useRouter();
  const showResult = useResultToast();
  const [pending, start] = useTransition();
  const [form, setForm] = useState<FormState>(() => {
    if (!project) return EMPTY;
    const { id: _id, images: _images, created_at: _c, updated_at: _u, ...rest } = project;
    void _id; void _images; void _c; void _u;
    return { ...EMPTY, ...rest };
  });
  const [slugTouched, setSlugTouched] = useState(Boolean(project));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await saveProject(project?.id ?? null, form);
      setErrors(res.ok ? {} : res.fieldErrors ?? {});
      if (!res.ok && res.fieldErrors) {
        const first = Object.keys(res.fieldErrors)[0];
        document.getElementById(`field-${first}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      if (showResult(res)) {
        if (!project && res.ok && res.data) router.replace(`/admin/projects/${res.data.id}`);
        else router.refresh();
      }
    });
  };

  const categoryOptions = Array.from(new Set(["Full Stack", "Frontend", "Backend", "Browser Extension", "Mobile", "Research", ...categories, form.category])).filter(Boolean);

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-3" noValidate>
      <div className="space-y-6 xl:col-span-2">
        <section className="panel space-y-5 p-6">
          <h2 className="font-display text-base font-semibold text-white">Basics</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div id="field-title" className="sm:col-span-2">
              <TextField
                label="Project name"
                required
                maxLength={120}
                value={form.title}
                error={errors.title}
                onChange={(v) => {
                  set("title", v);
                  if (!slugTouched) set("slug", slugify(v));
                }}
              />
            </div>
            <div id="field-slug">
              <TextField
                label="URL slug"
                required
                value={form.slug}
                error={errors.slug}
                help={`/projects/${form.slug || "…"}`}
                onChange={(v) => {
                  setSlugTouched(true);
                  set("slug", v.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                }}
              />
            </div>
            <div id="field-category">
              <TextField label="Category" required value={form.category} error={errors.category} onChange={(v) => set("category", v)} list="category-options" help="Used for the filter buttons." />
              <datalist id="category-options">
                {categoryOptions.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div id="field-summary" className="sm:col-span-2">
              <TextField label="Short description" multiline rows={2} maxLength={400} value={form.summary} error={errors.summary} onChange={(v) => set("summary", v)} help="Shown on the project card." />
            </div>
            <div id="field-tech_stack" className="sm:col-span-2">
              <TagsField label="Technology stack" value={form.tech_stack} onChange={(v) => set("tech_stack", v)} error={errors.tech_stack} suggestions={TECH_SUGGESTIONS} />
            </div>
            <TextField label="Period" value={form.period} onChange={(v) => set("period", v)} error={errors.period} placeholder="e.g. 2025 (optional)" />
          </div>
        </section>

        <section className="panel space-y-5 p-6">
          <h2 className="font-display text-base font-semibold text-white">Links</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div id="field-github_url">
              <TextField label="GitHub URL" type="url" value={form.github_url} error={errors.github_url} onChange={(v) => set("github_url", v)} placeholder="https://github.com/…" help="Leave empty to hide." />
            </div>
            <div id="field-live_url">
              <TextField label="Live demo URL" type="url" value={form.live_url} error={errors.live_url} onChange={(v) => set("live_url", v)} placeholder="https://…" help="Leave empty to hide." />
            </div>
          </div>
        </section>

        <section className="panel space-y-5 p-6">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Case study</h2>
            <p className="mt-1 text-xs text-fg-subtle">Each section only appears on the project page when it has content. Separate paragraphs with a blank line.</p>
          </div>
          <TextField label="Overview" multiline rows={5} maxLength={6000} value={form.description} error={errors.description} onChange={(v) => set("description", v)} />
          <div className="grid gap-5 md:grid-cols-2">
            <TextField label="Problem statement" multiline rows={5} maxLength={4000} value={form.problem} error={errors.problem} onChange={(v) => set("problem", v)} />
            <TextField label="Solution" multiline rows={5} maxLength={4000} value={form.solution} error={errors.solution} onChange={(v) => set("solution", v)} />
          </div>
          <TagsField label="Key features" value={form.features} onChange={(v) => set("features", v)} error={errors.features} help="Press Enter after each feature." />
          <div className="grid gap-5 md:grid-cols-2">
            <TextField label="Architecture" multiline rows={5} maxLength={4000} value={form.architecture} error={errors.architecture} onChange={(v) => set("architecture", v)} />
            <TextField label="Challenges" multiline rows={5} maxLength={4000} value={form.challenges} error={errors.challenges} onChange={(v) => set("challenges", v)} />
          </div>
        </section>

        {project ? (
          <GalleryManager projectId={project.id} images={project.images} />
        ) : (
          <section className="panel p-6 text-sm text-fg-muted">
            <h2 className="mb-1 font-display text-base font-semibold text-white">Screenshots</h2>
            Save the project once to start adding screenshots.
          </section>
        )}
      </div>

      <div className="space-y-6">
        <section className="panel space-y-3 p-6">
          <h2 className="mb-2 font-display text-base font-semibold text-white">Publishing</h2>
          <SelectField
            label="Status"
            value={form.status}
            onChange={(v) => set("status", v as FormState["status"])}
            options={[
              { value: "draft", label: "Draft — hidden from the site" },
              { value: "published", label: "Published — visible to everyone" },
            ]}
          />
          <Toggle label="Featured" description="Shown first and larger." checked={form.is_featured} onChange={(v) => set("is_featured", v)} />
        </section>

        <section className="panel p-6">
          <ImageUpload label="Thumbnail" folder="projects" value={form.thumbnail_path} onChange={(p) => set("thumbnail_path", p)} hint="16:9 works best · up to 5 MB" />
          <p className="mt-2 text-xs text-fg-subtle">Without a thumbnail, a generated cover is used.</p>
        </section>

        <section className="panel overflow-hidden" aria-label="Card preview">
          <p className="px-6 pt-5 font-mono text-[0.7rem] tracking-[0.2em] text-fg-subtle uppercase">Card preview</p>
          <div className="p-4">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-surface">
              <ProjectCover project={{ ...form, slug: form.slug || "preview", title: form.title || "Project" }} className="aspect-video w-full" sizes="360px" />
              <div className="p-4">
                <p className="font-mono text-[0.65rem] tracking-[0.18em] text-accent-3 uppercase">{form.category}</p>
                <p className="mt-1 font-display font-semibold text-white">{form.title || "Project name"}</p>
                {form.summary && <p className="mt-1 line-clamp-2 text-xs text-fg-muted">{form.summary}</p>}
                <div className="mt-3 flex flex-wrap gap-1">
                  {form.tech_stack.slice(0, 5).map((t) => (
                    <span key={t} className="chip text-[0.65rem]">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="sticky bottom-4 flex gap-2">
          <Link href="/admin/projects" className="btn btn-ghost">
            <ArrowLeft size={16} />
          </Link>
          <button type="submit" className="btn btn-primary flex-1" disabled={pending}>
            {pending ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
            {pending ? "Saving…" : project ? "Save changes" : "Create project"}
          </button>
          {project && form.status === "published" && (
            <a href={`/projects/${project.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" aria-label="View on site">
              <ExternalLink size={16} />
            </a>
          )}
        </div>
      </div>
    </form>
  );
}

function GalleryManager({ projectId, images }: { projectId: string; images: ProjectImage[] }) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const showResult = useResultToast();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [, start] = useTransition();

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, 12);
    setUploading(list.length);
    let added = 0;
    for (const file of list) {
      const problem = validateImage(file);
      if (problem) {
        toast("error", `${file.name}: ${problem}`);
        setUploading((n) => n - 1);
        continue;
      }
      const path = imagePath("projects", file);
      const { error } = await getBrowserClient().storage.from("media").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
      if (error) {
        toast("error", `${file.name}: ${error.message}`);
      } else {
        const res = await addProjectImage(projectId, path, file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
        if (res.ok) added++;
        else showResult(res);
      }
      setUploading((n) => n - 1);
    }
    if (input.current) input.current.value = "";
    if (added) toast("success", `${added} screenshot${added > 1 ? "s" : ""} added`);
    router.refresh();
  }

  return (
    <section className="panel space-y-5 p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-white">Screenshots</h2>
          <p className="mt-1 text-xs text-fg-subtle">Saved immediately. Shown as a gallery on the project page.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => input.current?.click()} disabled={uploading > 0}>
          {uploading > 0 ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}
          {uploading > 0 ? `Uploading ${uploading}…` : "Add screenshots"}
        </button>
        <input ref={input} type="file" multiple accept={IMAGE_TYPES.join(",")} className="sr-only" tabIndex={-1} onChange={(e) => upload(e.target.files)} aria-label="Screenshot files" />
      </div>

      {images.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/10 py-10 text-center text-sm text-fg-subtle">No screenshots yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {images.map((img, i) => (
            <li key={img.id} className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
              <div className="relative aspect-video">
                <Image src={mediaUrl(img.storage_path) ?? ""} alt={img.alt} fill sizes="320px" className="object-cover" />
              </div>
              <div className="flex items-center gap-1 p-2">
                <input
                  defaultValue={img.alt}
                  maxLength={200}
                  placeholder="Caption / alt text"
                  aria-label="Screenshot caption"
                  className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1.5 text-xs text-white outline-none focus:bg-white/[0.05]"
                  onBlur={(e) => {
                    if (e.target.value !== img.alt) start(async () => { showResult(await updateProjectImageAlt(img.id, e.target.value)); });
                  }}
                />
                <IconButton label="Move earlier" disabled={i === 0} onClick={() => start(async () => { await moveItem("project_images", img.id, "up"); router.refresh(); })}>
                  <ArrowUp size={14} />
                </IconButton>
                <IconButton label="Move later" disabled={i === images.length - 1} onClick={() => start(async () => { await moveItem("project_images", img.id, "down"); router.refresh(); })}>
                  <ArrowDown size={14} />
                </IconButton>
                <IconButton
                  label="Delete screenshot"
                  danger
                  onClick={async () => {
                    if (await confirm({ title: "Delete screenshot?", confirmLabel: "Delete", destructive: true })) {
                      start(async () => {
                        showResult(await deleteProjectImage(img.id));
                        router.refresh();
                      });
                    }
                  }}
                >
                  <Trash2 size={14} />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
