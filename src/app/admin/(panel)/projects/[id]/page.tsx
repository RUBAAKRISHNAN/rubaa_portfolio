import { notFound } from "next/navigation";
import { z } from "zod";
import { ProjectEditor } from "@/components/admin/project-editor";
import { PageHeader } from "@/components/admin/sidebar";
import { getAdminState } from "@/lib/admin/auth";
import type { Project, ProjectImage } from "@/lib/types";

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const admin = await getAdminState();
  if (admin.state !== "ok") return null;

  const [{ data: project }, { data: images }, { data: cats }] = await Promise.all([
    admin.supabase.from("projects").select("*").eq("id", id).maybeSingle(),
    admin.supabase.from("project_images").select("*").eq("project_id", id).order("sort_order"),
    admin.supabase.from("projects").select("category"),
  ]);
  if (!project) notFound();

  const full: Project = { ...(project as Omit<Project, "images">), images: (images ?? []) as ProjectImage[] };
  const categories = Array.from(new Set((cats ?? []).map((r: { category: string }) => r.category)));

  return (
    <>
      <PageHeader title={full.title} description={full.status === "published" ? "Published — changes go live when you save." : "Draft — not visible on the site."} />
      <ProjectEditor key={full.updated_at} project={full} categories={categories} />
    </>
  );
}
