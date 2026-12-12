import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/env";

/**
 * Service-role client. Bypasses RLS — use ONLY in server code for narrowly
 * scoped tasks (storing contact messages, rate limiting). Never import this
 * from a Client Component; the "server-only" import enforces that at build.
 */
export function createServiceClient(): SupabaseClient | null {
  const env = getSupabasePublicEnv();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!env || !key) return null;
  return createClient(env.url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
