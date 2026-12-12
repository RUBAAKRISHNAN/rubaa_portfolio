import { ResumeManager } from "@/components/admin/resume-manager";
import { PageHeader } from "@/components/admin/sidebar";
import { getAdminState } from "@/lib/admin/auth";
import type { ResumeMeta } from "@/lib/types";

export default async function ResumePage() {
  const admin = await getAdminState();
  if (admin.state !== "ok") return null;
  const { data } = await admin.supabase.from("resume_metadata").select("*").order("uploaded_at", { ascending: false });
  const rows = (data ?? []) as ResumeMeta[];

  // Short-lived signed URLs for in-dashboard preview (bucket is private).
  const signed = rows.length
    ? await admin.supabase.storage.from("resumes").createSignedUrls(
        rows.map((r) => r.storage_path),
        60 * 30,
      )
    : { data: [] };
  const urls = new Map((signed.data ?? []).map((s) => [s.path, s.signedUrl]));

  return (
    <>
      <PageHeader
        title="Resume"
        description="Upload, preview and publish your resume. The public Download Resume button always serves the published version — no links to update."
      />
      <ResumeManager resumes={rows.map((r) => ({ ...r, preview_url: urls.get(r.storage_path) ?? null }))} />
    </>
  );
}
