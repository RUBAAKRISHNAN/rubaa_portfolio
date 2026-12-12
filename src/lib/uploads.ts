/** Client + server shared upload rules. Storage buckets enforce the same limits. */

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PDF_MAX_BYTES = 10 * 1024 * 1024;

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

export function validateImage(file: File): string | null {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) return "Use a JPG, PNG, WebP or AVIF image.";
  if (file.size > IMAGE_MAX_BYTES) return "Images must be 5 MB or smaller.";
  return null;
}

export async function validatePdf(file: File): Promise<string | null> {
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return "Only PDF files are allowed.";
  if (file.size === 0) return "That file is empty.";
  if (file.size > PDF_MAX_BYTES) return "PDF must be 10 MB or smaller.";
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...head) !== "%PDF-") return "That file doesn't look like a valid PDF.";
  return null;
}

export function randomName(ext: string) {
  const rand = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${rand}.${ext}`;
}

export function imagePath(folder: "projects" | "avatar", file: File) {
  return `${folder}/${randomName(EXT[file.type] ?? "img")}`;
}

export function resumePath(file: File) {
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const base = file.name.replace(/\.pdf$/i, "").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "resume";
  return `resume/${stamp}-${base}.pdf`;
}
