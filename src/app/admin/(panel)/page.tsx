import { ArrowRight, CheckCircle2, CircleAlert, FileText, FolderKanban, Mail, Sparkles } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/admin/sidebar";
import { getAdminState } from "@/lib/admin/auth";
import { isEmailConfigured } from "@/lib/contact";
import type { ContactMessage } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export default async function OverviewPage() {
  const admin = await getAdminState();
  if (admin.state !== "ok") return null;
  const db = admin.supabase;

  const [published, drafts, skills, unread, recent, resume] = await Promise.all([
    db.from("projects").select("id", { count: "exact", head: true }).eq("status", "published"),
    db.from("projects").select("id", { count: "exact", head: true }).eq("status", "draft"),
    db.from("skills").select("id", { count: "exact", head: true }),
    db.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new"),
    db.from("contact_messages").select("id, name, subject, status, created_at").order("created_at", { ascending: false }).limit(5),
    db.from("resume_metadata").select("file_name, uploaded_at").eq("is_published", true).maybeSingle(),
  ]);

  const stats = [
    { label: "Published projects", value: published.count ?? 0, sub: `${drafts.count ?? 0} drafts`, href: "/admin/projects", icon: FolderKanban },
    { label: "Skills", value: skills.count ?? 0, sub: "across categories", href: "/admin/skills", icon: Sparkles },
    { label: "Unread messages", value: unread.count ?? 0, sub: "from the contact form", href: "/admin/messages", icon: Mail },
    {
      label: "Resume",
      value: resume.data ? "Live" : "None",
      sub: resume.data ? `Uploaded ${formatDate(resume.data.uploaded_at)}` : "Upload a PDF",
      href: "/admin/resume",
      icon: FileText,
    },
  ];

  const checks = [
    { ok: true, label: "Supabase connected", detail: "Database, auth and storage are reachable." },
    {
      ok: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY),
      label: "Contact messages stored",
      detail: "SUPABASE_SERVICE_ROLE_KEY lets the server save contact messages.",
    },
    { ok: isEmailConfigured(), label: "Email delivery", detail: "RESEND_API_KEY and CONTACT_TO_EMAIL send you each new message." },
    { ok: Boolean(resume.data), label: "Resume published", detail: "The Download Resume button only appears when a resume is published." },
    { ok: Boolean(process.env.NEXT_PUBLIC_SITE_URL), label: "Site URL set", detail: "NEXT_PUBLIC_SITE_URL is used for SEO, sitemap and social previews." },
  ];

  return (
    <>
      <PageHeader
        title="Overview"
        description="A snapshot of your portfolio. Every change you save here is published to the live site automatically."
        actions={
          <Link href="/admin/projects/new" className="btn btn-primary btn-sm">
            New project
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, sub, href, icon: Icon }) => (
          <Link key={label} href={href} className="panel group p-5 transition-colors hover:border-white/20">
            <div className="flex items-center justify-between text-fg-muted">
              <span className="text-sm">{label}</span>
              <Icon size={17} className="text-accent-3" />
            </div>
            <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-white">{value}</p>
            <p className="mt-1 text-xs text-fg-subtle">{sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="panel p-6 lg:col-span-3" aria-labelledby="recent-title">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="recent-title" className="font-display text-lg font-semibold text-white">
              Recent messages
            </h2>
            <Link href="/admin/messages" className="inline-flex items-center gap-1 text-sm text-fg-muted hover:text-white">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {(recent.data ?? []).length === 0 ? (
            <p className="py-8 text-center text-sm text-fg-subtle">No messages yet.</p>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {(recent.data as Pick<ContactMessage, "id" | "name" | "subject" | "status" | "created_at">[]).map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-3">
                  {m.status === "new" && <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{m.subject}</p>
                    <p className="truncate text-xs text-fg-subtle">{m.name}</p>
                  </div>
                  <span className="shrink-0 text-xs text-fg-subtle">{formatDate(m.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-6 lg:col-span-2" aria-labelledby="checks-title">
          <h2 id="checks-title" className="mb-4 font-display text-lg font-semibold text-white">
            Configuration
          </h2>
          <ul className="space-y-3">
            {checks.map((c) => (
              <li key={c.label} className="flex gap-3">
                {c.ok ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" /> : <CircleAlert size={18} className="mt-0.5 shrink-0 text-amber-400" />}
                <div>
                  <p className="text-sm font-medium text-white">{c.label}</p>
                  <p className="text-xs text-fg-subtle">{c.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
