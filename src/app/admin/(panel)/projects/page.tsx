import { Plus } from "lucide-react";
import Link from "next/link";
import { ProjectsTable } from "@/components/admin/projects-table";
import { PageHeader } from "@/components/admin/sidebar";
import { getAdminState } from "@/lib/admin/auth";

export default async function ProjectsPage() {
  const admin = await getAdminState();
  if (admin.state !== "ok") return null;
  const { data, error } = await admin.supabase
    .from("projects")
    .select("*, project_images(count)")
    .order("sort_order")
    .order("created_at");

  const projects = (data ?? []).map(({ project_images, ...p }) => ({
    ...p,
    image_count: (project_images as Array<{ count: number }> | null)?.[0]?.count ?? 0,
  }));

  return (
    <>
      <PageHeader
        title="Projects"
        description="Add, edit, publish, feature and reorder your projects. Featured projects appear first and larger on the site."
        actions={
          <Link href="/admin/projects/new" className="btn btn-primary btn-sm">
            <Plus size={16} /> New project
          </Link>
        }
      />
      {error ? <p className="panel p-6 text-sm text-red-300">Could not load projects: {error.message}</p> : <ProjectsTable projects={projects} />}
    </>
  );
}
