import "server-only";
import { createHash } from "node:crypto";
import type { ContactInput } from "@/lib/validation";

export const MIN_FILL_MS = 2500;
export const MAX_PER_WINDOW = 5;
export const WINDOW_MS = 60 * 60 * 1000;

export function hashIp(ip: string) {
  const salt = process.env.CONTACT_IP_SALT ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "portfolio";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export function clientIp(headers: Headers) {
  return (
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("cf-connecting-ip") ??
    "unknown"
  );
}

/**
 * Best-effort in-memory limiter (per server instance). The database check in
 * the route handler is the durable limit; this one stops bursts cheaply.
 */
const hits = new Map<string, number[]>();
export function memoryRateLimit(key: string, now = Date.now(), max = MAX_PER_WINDOW, windowMs = WINDOW_MS) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
  }
  return true;
}

/** Heuristic spam signals beyond the honeypot / timing traps. */
export function looksLikeSpam(input: ContactInput) {
  const links = (input.message.match(/https?:\/\//gi) ?? []).length;
  if (links > 3) return true;
  if (/\[url=|<a\s+href/i.test(input.message)) return true;
  return false;
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_TO_EMAIL);
}

/**
 * Sends the notification through Resend's REST API. Resolves to true ONLY when
 * Resend accepted the message and returned an id.
 */
export async function sendContactEmail(input: ContactInput): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>";
  if (!apiKey || !to) return { ok: false, error: "not_configured" };

  const html = `
    <div style="font-family:system-ui,sans-serif;line-height:1.6;color:#111">
      <h2 style="margin:0 0 12px">New portfolio message</h2>
      <p><strong>From:</strong> ${escapeHtml(input.name)} &lt;${escapeHtml(input.email)}&gt;</p>
      <p><strong>Subject:</strong> ${escapeHtml(input.subject)}</p>
      <hr style="border:none;border-top:1px solid #ddd;margin:16px 0" />
      <p style="white-space:pre-wrap">${escapeHtml(input.message)}</p>
    </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: to.split(",").map((s) => s.trim()).filter(Boolean),
        reply_to: input.email,
        subject: `[Portfolio] ${input.subject}`.slice(0, 200),
        text: `From: ${input.name} <${input.email}>\nSubject: ${input.subject}\n\n${input.message}`,
        html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (res.ok && body.id) return { ok: true };
    return { ok: false, error: body.message ?? `HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "request failed" };
  }
}
