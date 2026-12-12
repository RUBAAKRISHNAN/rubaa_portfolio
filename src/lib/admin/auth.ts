import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cache } from "react";
import { createSessionClient } from "@/lib/supabase/server";

export type AdminState =
  | { state: "unconfigured" }
  | { state: "signed_out" }
  | { state: "forbidden"; email: string | null }
  | { state: "ok"; supabase: SupabaseClient; user: User };

/**
 * Resolves the current visitor's admin status ON THE SERVER:
 *   1. getUser() validates the JWT with Supabase Auth (not just the cookie).
 *   2. is_admin() checks the admins table (security definer, RLS-safe).
 */
export const getAdminState = cache(async (): Promise<AdminState> => {
  const supabase = await createSessionClient();
  if (!supabase) return { state: "unconfigured" };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { state: "signed_out" };

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || isAdmin !== true) return { state: "forbidden", email: user.email ?? null };

  return { state: "ok", supabase, user };
});

export class AdminAuthError extends Error {}

/** For Server Actions: throws unless the caller is a verified administrator. */
export async function requireAdmin() {
  const admin = await getAdminState();
  if (admin.state !== "ok") throw new AdminAuthError("Not authorized");
  return admin;
}
