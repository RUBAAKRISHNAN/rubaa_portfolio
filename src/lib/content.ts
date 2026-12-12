import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import { seedContent } from "@/lib/seed-content";
import type { PortfolioContent, Project, ProjectImage } from "@/lib/types";

/**
 * Loads everything the public site needs in one round of parallel queries.
 * RLS guarantees only published / visible rows are returned to the anon key.
 * Uses the bundled seed content when Supabase is not configured (or is
 * unreachable during the build).
 */
export const getPortfolioContent = cache(async (): Promise<PortfolioContent> => {
  const supabase = createPublicClient();
  if (!supabase) return seedContent;

  try {
    const [profile, settings, projects, images, skills, education, experience, certifications, socialLinks, resume] =
      await Promise.all([
        supabase.from("profiles").select("*").eq("id", 1).maybeSingle(),
        supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
        supabase.from("projects").select("*").eq("status", "published").order("sort_order").order("created_at"),
        supabase.from("project_images").select("*").order("sort_order"),
        supabase.from("skills").select("*").eq("is_visible", true).order("sort_order"),
        supabase.from("education").select("*").eq("is_visible", true).order("sort_order"),
        supabase.from("experience").select("*").eq("is_visible", true).order("sort_order"),
        supabase.from("certifications").select("*").eq("is_visible", true).order("sort_order"),
        supabase.from("social_links").select("*").eq("is_visible", true).order("sort_order"),
        supabase.from("resume_metadata").select("id").eq("is_published", true).limit(1),
      ]);

    const failed = [profile, settings, projects, images, skills, education, experience, certifications, socialLinks, resume].find(
      (r) => r.error,
    );
    if (failed?.error) throw failed.error;

    const imagesByProject = new Map<string, ProjectImage[]>();
    for (const img of (images.data ?? []) as ProjectImage[]) {
      const list = imagesByProject.get(img.project_id) ?? [];
      list.push(img);
      imagesByProject.set(img.project_id, list);
    }

    return {
      source: "database",
      profile: profile.data ?? seedContent.profile,
      settings: settings.data ?? seedContent.settings,
      projects: ((projects.data ?? []) as Omit<Project, "images">[]).map((p) => ({
        ...p,
        images: imagesByProject.get(p.id) ?? [],
      })),
      skills: skills.data ?? [],
      education: education.data ?? [],
      experience: experience.data ?? [],
      certifications: certifications.data ?? [],
      socialLinks: socialLinks.data ?? [],
      // A bundled resume always exists, so the button shows even before one is uploaded.
      hasResume: true,
    };
  } catch (error) {
    // During `next build` fall back so a deploy never fails on a database hiccup.
    // At runtime, rethrow: a failed ISR regeneration makes Next keep serving the
    // last good page instead of overwriting it with the bundled defaults.
    if (process.env.NEXT_PHASE === "phase-production-build") {
      console.error("[content] Supabase unreachable during build — using bundled content:", error);
      return seedContent;
    }
    throw error;
  }
});

export async function getProjectBySlug(slug: string) {
  const content = await getPortfolioContent();
  const index = content.projects.findIndex((p) => p.slug === slug);
  if (index === -1) return null;
  const count = content.projects.length;
  return {
    content,
    project: content.projects[index],
    prev: count > 1 ? content.projects[(index - 1 + count) % count] : null,
    next: count > 1 ? content.projects[(index + 1) % count] : null,
  };
}
