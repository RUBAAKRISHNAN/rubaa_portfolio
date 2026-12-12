import { NextResponse, type NextRequest } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { BUNDLED_RESUME } from "@/lib/resume";

export const dynamic = "force-dynamic";

/**
 * Serves the CURRENTLY published resume: looks up resume_metadata and
 * redirects to a short-lived signed URL. The bucket is private and RLS only
 * allows reading the published file, so drafts / old versions are never exposed.
 * When nothing is published (or Supabase isn't configured) it falls back to
 * the resume bundled with the site.
 */
export async function GET(request: NextRequest) {
  const bundled = () =>
    NextResponse.redirect(new URL(BUNDLED_RESUME.path, request.url), {
      status: 307,
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    });

  const supabase = createPublicClient();
  if (!supabase) return bundled();

  const { data: resume, error } = await supabase
    .from("resume_metadata")
    .select("storage_path, file_name")
    .eq("is_published", true)
    .maybeSingle();
  if (error || !resume) return bundled();

  const { data: signed, error: signError } = await supabase.storage
    .from("resumes")
    .createSignedUrl(resume.storage_path, 120, { download: resume.file_name });
  if (signError || !signed?.signedUrl) {
    console.error("[resume] could not sign URL:", signError?.message);
    return bundled();
  }

  return NextResponse.redirect(signed.signedUrl, { status: 307, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
