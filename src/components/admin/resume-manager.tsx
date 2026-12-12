"use client";

import { CheckCircle2, Download, Eye, FileText, Loader2, Trash2, Upload, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deleteResume, publishResume, registerResume, unpublishResume } from "@/app/admin/actions";
import { useFeedback, useResultToast } from "@/components/admin/feedback";
import { Toggle } from "@/components/admin/fields";
import { getBrowserClient } from "@/lib/supabase/browser";
import type { ResumeMeta } from "@/lib/types";
import { resumePath, validatePdf } from "@/lib/uploads";
import { cn, formatBytes, formatDate } from "@/lib/utils";

type Row = ResumeMeta & { preview_url: string | null };

export function ResumeManager({ resumes }: { resumes: Row[] }) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const showResult = useResultToast();
  const input = useRef<HTMLInputElement>(null);
  const [publish, setPublish] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const published = resumes.find((r) => r.is_published) ?? null;
  const [previewId, setPreviewId] = useState<string | null>(published?.id ?? resumes[0]?.id ?? null);
  const preview = resumes.find((r) => r.id === previewId) ?? null;

  async function upload(file: File | undefined) {
    if (!file) return;
    const problem = await validatePdf(file);
    if (problem) return toast("error", problem);
    setUploading(true);
    try {
      const path = resumePath(file);
      const { error } = await getBrowserClient().storage.from("resumes").upload(path, file, { contentType: "application/pdf", upsert: false });
      if (error) throw error;
      const res = await registerResume({ storage_path: path, file_name: file.name, publish });
      if (showResult(res)) {
        if (res.ok && res.data) setPreviewId(res.data.id);
        router.refresh();
      }
    } catch (err) {
      toast("error", `Upload failed: ${err instanceof Error ? err.message : "unknown error"}`);
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }

  const act = (id: string, fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) => {
    setBusy(id);
    start(async () => {
      showResult(await fn());
      setBusy(null);
      router.refresh();
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-5">
      <div className="space-y-6 xl:col-span-2">
        <section className="panel p-6">
          <h2 className="font-display text-base font-semibold text-white">Currently published</h2>
          {published ? (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.05] p-4">
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-400" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-white">{published.file_name}</p>
                <p className="text-xs text-fg-subtle">
                  Uploaded {formatDate(published.uploaded_at, true)} · {formatBytes(published.size_bytes)}
                </p>
                <a href="/api/resume" target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm mt-3">
                  <Download size={14} /> Download current resume
                </a>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-fg-muted">No resume is published, so the Download Resume button is hidden on the site.</p>
          )}
        </section>

        <section className="panel space-y-4 p-6">
          <h2 className="font-display text-base font-semibold text-white">{published ? "Replace resume" : "Upload resume"}</h2>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              void upload(e.dataTransfer.files[0]);
            }}
            className={cn("rounded-2xl border border-dashed p-8 text-center transition-colors", dragOver ? "border-accent bg-accent/10" : "border-white/15")}
          >
            {uploading ? (
              <Loader2 size={28} className="mx-auto animate-spin text-accent-3" />
            ) : (
              <UploadCloud size={28} className="mx-auto text-accent-3" />
            )}
            <p className="mt-3 text-sm text-white">{uploading ? "Uploading and verifying…" : "Drop a PDF here"}</p>
            <p className="mt-1 text-xs text-fg-subtle">PDF only · up to 10 MB</p>
            <button type="button" className="btn btn-primary btn-sm mt-4" onClick={() => input.current?.click()} disabled={uploading}>
              <Upload size={15} /> Choose file
            </button>
            <input ref={input} type="file" accept="application/pdf,.pdf" className="sr-only" tabIndex={-1} onChange={(e) => upload(e.target.files?.[0])} aria-label="Resume PDF" />
          </div>
          <Toggle label="Publish immediately" description="The site's Download Resume button will serve this file right away." checked={publish} onChange={setPublish} />
        </section>

        <section className="panel overflow-hidden">
          <h2 className="px-6 pt-5 pb-3 font-display text-base font-semibold text-white">All versions</h2>
          {resumes.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-fg-subtle">No resumes uploaded yet.</p>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {resumes.map((r) => (
                <li key={r.id} className={cn("flex items-center gap-3 px-6 py-3", previewId === r.id && "bg-white/[0.03]")}>
                  <FileText size={18} className="shrink-0 text-fg-muted" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-white">{r.file_name}</p>
                    <p className="text-xs text-fg-subtle">
                      {formatDate(r.uploaded_at, true)} · {formatBytes(r.size_bytes)}
                    </p>
                  </div>
                  {busy === r.id && <Loader2 size={15} className="animate-spin text-fg-muted" />}
                  {r.is_published ? (
                    <button type="button" className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[0.7rem] text-emerald-300" onClick={() => act(r.id, () => unpublishResume(r.id))} title="Click to unpublish">
                      Live
                    </button>
                  ) : (
                    <button type="button" className="rounded-full border border-white/15 px-2.5 py-1 text-[0.7rem] text-fg-muted hover:text-white" onClick={() => act(r.id, () => publishResume(r.id))}>
                      Publish
                    </button>
                  )}
                  <button type="button" onClick={() => setPreviewId(r.id)} className="grid h-8 w-8 place-items-center rounded-lg text-fg-muted hover:bg-white/[0.07] hover:text-white" aria-label={`Preview ${r.file_name}`}>
                    <Eye size={15} />
                  </button>
                  <button
                    type="button"
                    className="grid h-8 w-8 place-items-center rounded-lg text-fg-muted hover:bg-red-500/15 hover:text-red-300"
                    aria-label={`Delete ${r.file_name}`}
                    onClick={async () => {
                      const ok = await confirm({
                        title: "Delete this resume?",
                        body: r.is_published ? "It is currently published — the Download Resume button will disappear until you publish another." : "The file will be permanently removed.",
                        confirmLabel: "Delete",
                        destructive: true,
                      });
                      if (ok) act(r.id, () => deleteResume(r.id));
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel flex min-h-[70vh] flex-col overflow-hidden xl:col-span-3" aria-label="PDF preview">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3">
          <p className="truncate text-sm text-white">{preview ? preview.file_name : "Preview"}</p>
          {preview?.preview_url && (
            <a href={preview.preview_url} target="_blank" rel="noopener noreferrer" className="text-xs text-fg-muted hover:text-white">
              Open in new tab
            </a>
          )}
        </div>
        {preview?.preview_url ? (
          <iframe key={preview.id} src={preview.preview_url} title={`Preview of ${preview.file_name}`} className="w-full flex-1 bg-white" />
        ) : (
          <div className="grid flex-1 place-items-center p-10 text-sm text-fg-subtle">Upload a PDF to preview it here.</div>
        )}
      </section>
    </div>
  );
}
