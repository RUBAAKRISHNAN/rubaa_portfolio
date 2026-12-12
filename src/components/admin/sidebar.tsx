"use client";

import {
  Award,
  Briefcase,
  ExternalLink,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Link2,
  LogOut,
  Mail,
  Menu,
  Settings,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/profile", label: "Profile", icon: UserRound },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/skills", label: "Skills", icon: Sparkles },
  { href: "/admin/education", label: "Education", icon: GraduationCap },
  { href: "/admin/experience", label: "Experience", icon: Briefcase },
  { href: "/admin/certifications", label: "Certifications", icon: Award },
  { href: "/admin/social", label: "Social links", icon: Link2 },
  { href: "/admin/resume", label: "Resume", icon: FileText },
  { href: "/admin/messages", label: "Messages", icon: Mail, badge: true },
  { href: "/admin/settings", label: "Website settings", icon: Settings },
];

export function Sidebar({ email, unread }: { email: string; unread: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pt-6 pb-8">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-[linear-gradient(135deg,var(--accent),var(--accent-2))] font-display text-xs font-semibold text-white">CMS</span>
        <div>
          <p className="font-display text-sm font-semibold tracking-tight text-white">Portfolio</p>
          <p className="text-xs text-fg-subtle">Admin dashboard</p>
        </div>
      </div>
      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto px-3">
        <ul className="space-y-0.5">
          {NAV.map(({ href, label, icon: Icon, badge }) => {
            const active = isActive(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                    active ? "bg-white/[0.07] text-white shadow-[inset_0_0_0_1px_rgb(255_255_255_/_0.06)]" : "text-fg-muted hover:bg-white/[0.04] hover:text-white",
                  )}
                >
                  <Icon size={17} className={active ? "text-accent-3" : ""} aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {badge && unread > 0 && (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[0.65rem] font-semibold text-white" aria-label={`${unread} unread`}>
                      {unread}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="space-y-1 border-t border-white/[0.06] p-3">
        <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-fg-muted hover:bg-white/[0.04] hover:text-white">
          <ExternalLink size={17} aria-hidden="true" /> View website
        </a>
        <form action={signOut}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-fg-muted hover:bg-white/[0.04] hover:text-white">
            <LogOut size={17} aria-hidden="true" /> Sign out
          </button>
        </form>
        <p className="truncate px-3 pt-2 text-xs text-fg-subtle" title={email}>
          {email}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.06] bg-bg/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <span className="font-display text-sm font-semibold">Portfolio admin</span>
        <button type="button" className="btn btn-ghost btn-icon h-10 w-10" onClick={() => setOpen(true)} aria-label="Open navigation" aria-expanded={open}>
          <Menu size={18} />
        </button>
      </div>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/[0.06] bg-[#0a0806] lg:block">{content}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} aria-label="Close navigation" />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-white/[0.06] bg-[#0a0806]">
            <button type="button" className="btn btn-ghost btn-icon absolute top-4 right-3 h-9 w-9" onClick={() => setOpen(false)} aria-label="Close navigation">
              <X size={16} />
            </button>
            {content}
          </aside>
        </div>
      )}
    </>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
