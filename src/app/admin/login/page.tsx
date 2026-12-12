import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminState } from "@/lib/admin/auth";

// Always render per request: admin pages depend on the session cookie.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default async function LoginPage() {
  const admin = await getAdminState();
  if (admin.state === "ok") redirect("/admin");

  return (
    <main className="relative grid min-h-[100dvh] place-items-center overflow-hidden px-4">
      <div className="grid-bg pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--accent)_22%,transparent),transparent_70%)]"
        aria-hidden="true"
      />
      <div className="panel ring-gradient relative w-full max-w-sm p-8">
        <span className="mb-6 grid h-11 w-11 place-items-center rounded-xl bg-[linear-gradient(135deg,var(--accent),var(--accent-2))] font-display text-xs font-semibold text-white">
          CMS
        </span>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white">Admin sign in</h1>
        <p className="mt-2 mb-7 text-sm text-fg-muted">Restricted area. Accounts are created by the site owner only.</p>
        {admin.state === "unconfigured" ? (
          <p className="rounded-xl border border-amber-400/25 bg-amber-400/[0.07] p-4 text-sm text-amber-100">
            Supabase is not configured yet. Follow <code>docs/SETUP.md</code> to connect a project.
          </p>
        ) : (
          <LoginForm />
        )}
      </div>
    </main>
  );
}
