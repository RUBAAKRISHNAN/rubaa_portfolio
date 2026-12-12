/**
 * Centralised environment access. Public values are inlined at build time by
 * Next.js; server-only values must only be read from server code.
 */

export function getSupabasePublicEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anonKey || url.includes("your-project-ref")) return null;
  return { url: url.replace(/\/$/, ""), anonKey };
}

export const isSupabaseConfigured = () => getSupabasePublicEnv() !== null;

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

/** Public URL of an object in the public "media" bucket. */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  // Images bundled with the site (public/projects/...).
  if (path.startsWith("/") && !path.startsWith("//")) return path;
  const env = getSupabasePublicEnv();
  if (!env) return null;
  return `${env.url}/storage/v1/object/public/media/${path.split("/").map(encodeURIComponent).join("/")}`;
}
