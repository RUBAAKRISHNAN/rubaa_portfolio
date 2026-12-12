import { NextResponse, type NextRequest } from "next/server";
import {
  MAX_PER_WINDOW,
  MIN_FILL_MS,
  WINDOW_MS,
  clientIp,
  hashIp,
  isEmailConfigured,
  looksLikeSpam,
  memoryRateLimit,
  sendContactEmail,
} from "@/lib/contact";
import { createServiceClient } from "@/lib/supabase/service";
import { contactSchema, fieldErrors } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;

const fail = (status: number, error: string, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ error, ...extra }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  // 1. Same-origin only (blocks cross-site form posts).
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return fail(403, "Cross-origin requests are not allowed.");
    } catch {
      return fail(403, "Invalid origin.");
    }
  }
  if (!request.headers.get("content-type")?.includes("application/json")) return fail(415, "Expected JSON.");

  // 2. Bounded body + schema validation.
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return fail(413, "Message is too large.");
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail(400, "Invalid request.");
  }
  const parsed = contactSchema.safeParse(json);
  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    if (errors.website) return fail(400, "Unable to send message.");
    return fail(422, "Please fix the highlighted fields.", { fieldErrors: errors });
  }
  const input = parsed.data;

  // 3. Spam traps: honeypot is handled by the schema; form filled implausibly fast; link spam.
  if (input.startedAt && Date.now() - input.startedAt < MIN_FILL_MS) {
    return fail(400, "That was quick! Please take a moment and try again.");
  }
  if (looksLikeSpam(input)) return fail(400, "Your message looks like spam. Please remove extra links and try again.");

  // 4. Rate limiting (per instance memory + durable DB window).
  const ipHash = hashIp(clientIp(request.headers));
  if (!memoryRateLimit(ipHash)) return fail(429, "Too many messages. Please try again later.");

  const db = createServiceClient();
  const emailReady = isEmailConfigured();
  if (!db && !emailReady) {
    return fail(503, "The contact form isn't configured yet. Please reach out by email instead.");
  }

  let messageId: string | null = null;
  if (db) {
    const since = new Date(Date.now() - WINDOW_MS).toISOString();
    const { count, error: countError } = await db
      .from("contact_messages")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("created_at", since);
    if (!countError && (count ?? 0) >= MAX_PER_WINDOW) return fail(429, "Too many messages. Please try again later.");

    const { data, error } = await db
      .from("contact_messages")
      .insert({
        name: input.name,
        email: input.email,
        subject: input.subject,
        message: input.message,
        ip_hash: ipHash,
        user_agent: (request.headers.get("user-agent") ?? "").slice(0, 400),
        email_status: emailReady ? "pending" : "not_configured",
      })
      .select("id")
      .single();
    if (error) console.error("[contact] failed to store message:", error.message);
    else messageId = data.id;
  }

  // 5. Email delivery — success is only reported when the provider confirms.
  const result = emailReady ? await sendContactEmail(input) : { ok: false, error: "not_configured" };
  if (db && messageId) {
    await db
      .from("contact_messages")
      .update({ email_status: result.ok ? "sent" : emailReady ? "failed" : "not_configured" })
      .eq("id", messageId);
  }
  if (!result.ok && emailReady) console.error("[contact] email delivery failed:", result.error);

  if (result.ok) return NextResponse.json({ status: "sent" }, { headers: { "Cache-Control": "no-store" } });
  if (messageId) return NextResponse.json({ status: "stored" }, { headers: { "Cache-Control": "no-store" } });
  return fail(502, "Your message couldn't be delivered right now. Please try again later or reach out by email.");
}
