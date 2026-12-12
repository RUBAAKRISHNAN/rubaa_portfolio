import { ShieldAlert, Wrench } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/app/admin/actions";
import { FeedbackProvider } from "@/components/admin/feedback";
import { Sidebar } from "@/components/admin/sidebar";
import { getAdminState } from "@/lib/admin/auth";

// Always render per request: admin pages depend on the session cookie.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

function Notice({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-[100dvh] place-items-center px-6">
      <div className="panel w-full max-w-lg p-8">
        <div className="mb-4 text-accent-3">{icon}</div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white">{title}</h1>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-fg-muted">{children}</div>
      </div>
    </main>
  );
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminState();

  if (admin.state === "unconfigured") {
    return (
      <Notice icon={<Wrench size={28} />} title="Connect Supabase to enable the dashboard">
        <p>
          The public site is running on bundled content. To manage it from here, create a Supabase project, run the migration in{" "}
          <code className="text-white">supabase/migrations</code>, and set <code className="text-white">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="text-white">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
        </p>
        <p>
          Step-by-step instructions: <code className="text-white">docs/SETUP.md</code>.
        </p>
      </Notice>
    );
  }

  if (admin.state === "signed_out") redirect("/admin/login");

  if (admin.state === "forbidden") {
    return (
      <Notice icon={<ShieldAlert size={28} />} title="Not authorized">
        <p>
          You are signed in as <strong className="text-white">{admin.email ?? "an unknown user"}</strong>, but this account is not an administrator.
        </p>
        <form action={signOut}>
          <button className="btn btn-primary btn-sm mt-2" type="submit">
            Sign out
          </button>
        </form>
      </Notice>
    );
  }

  const { count: unread } = await admin.supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new");

  return (
    <FeedbackProvider>
      <div className="min-h-[100dvh] bg-[#05070d]">
        <Sidebar email={admin.user.email ?? ""} unread={unread ?? 0} />
        <main className="lg:pl-64">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">{children}</div>
        </main>
      </div>
    </FeedbackProvider>
  );
}
