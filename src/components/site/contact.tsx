import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import { ContactForm } from "@/components/site/contact-form";
import { SectionHeading } from "@/components/site/section-heading";
import type { Profile, SiteSettings, SocialLink } from "@/lib/types";

export function Contact({ profile, settings, socialLinks }: { profile: Profile; settings: SiteSettings; socialLinks: SocialLink[] }) {
  const channels = [
    profile.email && { icon: <Mail size={18} aria-hidden="true" />, label: "Email", value: profile.email, href: `mailto:${profile.email}` },
    profile.github_url && {
      icon: <GithubIcon size={18} />,
      label: "GitHub",
      value: profile.github_url.replace(/^https?:\/\/(www\.)?/, ""),
      href: profile.github_url,
      external: true,
    },
    profile.linkedin_url && {
      icon: <LinkedinIcon size={17} />,
      label: "LinkedIn",
      value: profile.linkedin_url.replace(/^https?:\/\/(www\.)?/, ""),
      href: profile.linkedin_url,
      external: true,
    },
    profile.phone && { icon: <Phone size={18} aria-hidden="true" />, label: "Phone", value: profile.phone, href: `tel:${profile.phone.replace(/[^\d+]/g, "")}` },
    profile.location && { icon: <MapPin size={18} aria-hidden="true" />, label: "Location", value: profile.location },
  ].filter(Boolean) as Array<{ icon: React.ReactNode; label: string; value: string; href?: string; external?: boolean }>;

  return (
    <section id="contact" className="section pb-24" aria-labelledby="contact-title">
      <div className="container-page">
        <SectionHeading
          id="contact-title"
          index="05"
          eyebrow="Contact"
          title={
            <>
              Let&apos;s build something <span className="text-gradient-accent">together.</span>
            </>
          }
          description="Have a role, a freelance project or an idea you'd like to explore? Send a message — I read every one."
        />

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-3 lg:col-span-5" data-reveal>
            {channels.map((c) => {
              const inner = (
                <>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-accent-3 transition-colors group-hover:text-white">
                    {c.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-[0.7rem] tracking-[0.18em] text-fg-subtle uppercase">{c.label}</span>
                    <span className="block text-[0.95rem] font-medium [overflow-wrap:anywhere] text-white">{c.value}</span>
                  </span>
                  {c.href && (
                    <ArrowUpRight size={17} className="shrink-0 text-fg-subtle transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" aria-hidden="true" />
                  )}
                </>
              );
              return c.href ? (
                <a
                  key={c.label}
                  href={c.href}
                  {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="panel spotlight group flex items-center gap-4 p-4 transition-colors hover:border-white/20"
                >
                  {inner}
                </a>
              ) : (
                <div key={c.label} className="panel flex items-center gap-4 p-4">
                  {inner}
                </div>
              );
            })}

            {settings.show_social_links && socialLinks.length > 0 && (
              <ul className="flex flex-wrap gap-2 pt-2" aria-label="More profiles">
                {socialLinks.map((s) => (
                  <li key={s.id}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="chip px-3.5 py-2 text-sm text-fg hover:border-white/30">
                      {s.label || s.platform}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="panel ring-gradient relative min-w-0 overflow-hidden p-6 sm:p-8 lg:col-span-7" data-reveal style={{ "--reveal-delay": "0.1s" } as React.CSSProperties}>
            <div
              className="pointer-events-none absolute -top-32 -right-32 h-72 w-72 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--accent)_22%,transparent),transparent_70%)]"
              aria-hidden="true"
            />
            <h3 className="relative mb-6 font-display text-xl font-semibold tracking-tight text-white">Send a message</h3>
            <div className="relative">
              <ContactForm fallbackEmail={profile.email} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
