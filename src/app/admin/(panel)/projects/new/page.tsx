import { ProjectEditor } from "@/components/admin/project-editor";
import { PageHeader } from "@/components/admin/sidebar";
import { getAdminState } from "@/lib/admin/auth";

export default async function NewProjectPage() {
  const admin = await getAdminState();
  if (admin.state !== "ok") return null;
  const { data } = await admin.supabase.from("projects").select("category");
  const categories = Array.from(new Set((data ?? []).map((r: { category: string }) => r.category)));
  return (
    <>
      <PageHeader title="New project" description="Projects start as drafts. Publish when you're ready." />
      <ProjectEditor project={null} categories={categories} />
    </>
  );
}
