"use client";

import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { discardUpload } from "@/app/admin/actions";
import { useFeedback } from "@/components/admin/feedback";
import { mediaUrl } from "@/lib/env";
import { getBrowserClient } from "@/lib/supabase/browser";
import { IMAGE_TYPES, imagePath, validateImage } from "@/lib/uploads";
import { cn } from "@/lib/utils";

/**
 * Uploads straight from the browser to the public "media" bucket (the
 * signed-in admin's session; Storage RLS only allows admins to write). The
 * returned path is stored by the parent form when it is saved.
 */
export function ImageUpload({
  label,
  value,
  onChange,
  folder,
  aspect = "aspect-video",
  hint,
}: {
  label: string;
  value: string | null;
  onChange: (path: string | null) => void;
  folder: "projects" | "avatar";
  aspect?: string;
  hint?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const { toast } = useFeedback();
  const [uploadedThisSession, setUploaded] = useState<string | null>(null);
  const src = mediaUrl(value);

  async function handle(file: File | undefined) {
    if (!file) return;
    const problem = validateImage(file);
    if (problem) return toast("error", problem);
    setBusy(true);
    try {
      const path = imagePath(folder, file);
      const { error } = await getBrowserClient().storage.from("media").upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (error) throw error;
      // Clean up a previous unsaved upload from this session.
      if (uploadedThisSession) void discardUpload(uploadedThisSession);
      setUploaded(path);
      onChange(path);
      toast("success", "Image uploaded — remember to save");
    } catch (err) {
      toast("error", `Upload failed: ${err instanceof Error ? err.message : "unknown error"}`);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <p className="field-label">{label}</p>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handle(e.dataTransfer.files[0]);
        }}
        className={cn(
          "group relative overflow-hidden rounded-2xl border border-dashed transition-colors",
          aspect,
          dragOver ? "border-accent bg-accent/10" : "border-white/15 bg-white/[0.02]",
        )}
      >
        {src ? (
          <Image src={src} alt="Upload preview" fill sizes="400px" className="object-cover" />
        ) : (
          <button type="button" onClick={() => input.current?.click()} className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-fg-muted hover:text-white">
            <ImagePlus size={26} />
            <span className="text-sm">Click or drop an image</span>
            <span className="text-xs text-fg-subtle">{hint ?? "JPG, PNG, WebP or AVIF · up to 5 MB"}</span>
          </button>
        )}
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-black/60">
            <Loader2 className="animate-spin text-white" />
          </div>
        )}
        {src && !busy && (
          <div className="absolute right-2 bottom-2 flex gap-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <button type="button" onClick={() => input.current?.click()} className="btn btn-ghost btn-sm bg-black/60 backdrop-blur">
              <Upload size={14} /> Replace
            </button>
            <button type="button" onClick={() => onChange(null)} className="btn btn-ghost btn-sm bg-black/60 text-red-300 backdrop-blur" aria-label="Remove image">
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>
      <input ref={input} type="file" accept={IMAGE_TYPES.join(",")} className="sr-only" tabIndex={-1} onChange={(e) => handle(e.target.files?.[0])} aria-label={`${label} file`} />
    </div>
  );
}
