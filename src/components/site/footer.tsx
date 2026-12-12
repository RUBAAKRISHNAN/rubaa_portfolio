import { Mail } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import type { Profile, SiteSettings } from "@/lib/types";

export function Footer({ profile, settings, navItems }: { profile: Profile; settings: SiteSettings; navItems: Array<{ id: string; label: string }> }) {
  const year = new Date().getFullYear();
  return (
    <footer className="relative border-t border-white/[0.06]">
      <div className="pointer-events-none absolute inset-x-0 -top-px mx-auto h-px max-w-3xl bg-[linear-gradient(90deg,transparent,var(--accent),var(--accent-2),transparent)]" aria-hidden="true" />
      <div className="container-page flex flex-col gap-10 py-14 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">{profile.full_name}</p>
          <p className="mt-2 text-fg-muted">
            {profile.title}
            {profile.location && ` · ${profile.location}`}
          </p>
          {settings.show_social_links && (
            <div className="mt-6 flex gap-2">
              {profile.github_url && (
                <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-icon" aria-label="GitHub (opens in new tab)">
                  <GithubIcon size={18} />
                </a>
              )}
              {profile.linkedin_url && (
                <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-icon" aria-label="LinkedIn (opens in new tab)">
                  <LinkedinIcon size={17} />
                </a>
              )}
              {profile.email && (
                <a href={`mailto:${profile.email}`} className="btn btn-ghost btn-icon" aria-label={`Email ${profile.email}`}>
                  <Mail size={17} aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-fg-muted">
            {navItems.map((item) => (
              <li key={item.id}>
                <a href={`/#${item.id}`} className="transition-colors hover:text-white">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-fg-subtle md:text-right">
            © {year} {profile.full_name}. Designed &amp; built with Next.js, Three.js and Supabase.
          </p>
        </nav>
      </div>
    </footer>
  );
}
