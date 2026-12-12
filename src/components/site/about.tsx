import { Award, Briefcase, ExternalLink, GraduationCap, MapPin, Quote, Sparkles } from "lucide-react";
import Image from "next/image";
import { SectionHeading } from "@/components/site/section-heading";
import { mediaUrl } from "@/lib/env";
import type { Certification, Education, Experience, Profile } from "@/lib/types";
import { initials, periodLabel } from "@/lib/utils";

export function About({
  profile,
  education,
  experience = [],
  certifications = [],
}: {
  profile: Profile;
  education: Education[];
  experience?: Experience[];
  certifications?: Certification[];
}) {
  const avatar = mediaUrl(profile.avatar_path);
  const primaryEdu = education[0];

  return (
    <section id="about" className="section" aria-labelledby="about-title">
      <div className="container-page">
        <SectionHeading
          id="about-title"
          index="01"
          eyebrow="About"
          title={
            <>
              Turning ideas into <span className="text-gradient-accent">functional products.</span>
            </>
          }
        />

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          {/* Portrait column */}
          <div className="lg:col-span-5" data-reveal>
            <div className="relative mx-auto max-w-md lg:sticky lg:top-28">
              <div className="ring-gradient relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-surface">
                {avatar ? (
                  <Image
                    src={avatar}
                    alt={`Portrait of ${profile.full_name}`}
                    fill
                    sizes="(min-width: 1024px) 420px, 90vw"
                    className="object-cover"
                    priority={false}
                  />
                ) : (
                  <div className="absolute inset-0 grid place-items-center overflow-hidden" role="img" aria-label={`${profile.full_name} monogram`}>
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--accent)_35%,transparent),transparent_55%),radial-gradient(circle_at_75%_80%,color-mix(in_oklab,var(--accent-2)_35%,transparent),transparent_55%)]" />
                    <div className="grid-bg absolute inset-0" />
                    <div className="animate-spin-slow absolute h-[70%] w-[70%] rounded-full border border-dashed border-white/15" />
                    <div className="absolute h-[52%] w-[52%] rounded-full border border-white/10" />
                    <span className="relative font-display text-[clamp(4rem,12vw,7rem)] font-semibold tracking-tighter text-white/90">
                      {initials(profile.full_name)}
                    </span>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-bg/90 to-transparent" />
                <div className="absolute inset-x-5 bottom-5 flex flex-wrap gap-2">
                  {profile.location && (
                    <span className="chip glass text-fg">
                      <MapPin size={13} className="text-accent-3" aria-hidden="true" />
                      {profile.location}
                    </span>
                  )}
                  <span className="chip glass text-fg">
                    <Sparkles size={13} className="text-accent-2" aria-hidden="true" />
                    {profile.title}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Copy column */}
          <div className="space-y-10 lg:col-span-7">
            <p className="text-xl leading-relaxed text-white/90 sm:text-2xl sm:leading-relaxed" data-reveal>
              {profile.about}
            </p>

            {profile.interests.length > 0 && (
              <div data-reveal>
                <h3 className="mb-4 font-mono text-xs tracking-[0.2em] text-fg-subtle uppercase">Technical interests</h3>
                <ul className="flex flex-wrap gap-2.5">
                  {profile.interests.map((interest) => (
                    <li key={interest} className="chip px-4 py-2 text-sm text-fg">
                      <span className="h-1.5 w-1.5 rounded-full bg-[linear-gradient(135deg,var(--accent-3),var(--accent-2))]" aria-hidden="true" />
                      {interest}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              {profile.philosophy && (
                <figure className="panel spotlight p-6 sm:col-span-2" data-reveal>
                  <Quote size={22} className="mb-4 text-accent-2" aria-hidden="true" />
                  <blockquote className="font-display text-lg leading-snug tracking-tight text-white sm:text-xl">{profile.philosophy}</blockquote>
                  <figcaption className="mt-4 font-mono text-xs tracking-[0.2em] text-fg-subtle uppercase">Development philosophy</figcaption>
                </figure>
              )}

              {primaryEdu && (
                <div className="panel p-6 sm:col-span-2" data-reveal>
                  <div className="flex items-start gap-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-accent-3">
                      <GraduationCap size={20} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-mono text-xs tracking-[0.2em] text-fg-subtle uppercase">Education</h3>
                      <p className="mt-2 text-lg font-semibold text-white">
                        {primaryEdu.degree}
                        {primaryEdu.field && <span className="font-normal text-fg-muted"> — {primaryEdu.field}</span>}
                      </p>
                      <p className="mt-1 text-fg-muted">
                        {primaryEdu.institution}
                        {primaryEdu.location && `, ${primaryEdu.location}`}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {primaryEdu.grade && <span className="chip text-accent-3">{primaryEdu.grade}</span>}
                        {periodLabel(primaryEdu.start_label, primaryEdu.end_label) && (
                          <span className="chip">{periodLabel(primaryEdu.start_label, primaryEdu.end_label)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {experience.length > 0 && (
                <div className="panel p-6 sm:col-span-2" data-reveal>
                  <h3 className="mb-4 flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-fg-subtle uppercase">
                    <Briefcase size={15} className="text-accent-3" aria-hidden="true" />
                    Experience
                  </h3>
                  <ul className="space-y-5">
                    {experience.map((x) => (
                      <li key={x.id}>
                        <p className="font-semibold text-white">
                          {x.title}
                          {x.organization && <span className="font-normal text-fg-muted"> · {x.organization}</span>}
                        </p>
                        {periodLabel(x.start_label, x.end_label) && (
                          <p className="mt-0.5 font-mono text-xs text-fg-subtle">{periodLabel(x.start_label, x.end_label)}</p>
                        )}
                        {x.description && <p className="mt-2 leading-relaxed text-fg-muted">{x.description}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {certifications.length > 0 && (
                <div className="panel p-6 sm:col-span-2" data-reveal>
                  <h3 className="mb-4 flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-fg-subtle uppercase">
                    <Award size={15} className="text-accent-2" aria-hidden="true" />
                    Certifications
                  </h3>
                  <ul className="space-y-3">
                    {certifications.map((c) => (
                      <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <span className="text-white">
                          {c.name}
                          {c.issuer && <span className="text-fg-muted"> · {c.issuer}</span>}
                        </span>
                        <span className="flex items-center gap-3 font-mono text-xs text-fg-subtle">
                          {c.issued_label}
                          {c.credential_url && (
                            <a
                              href={c.credential_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-accent-3 hover:text-white"
                              aria-label={`${c.name} credential (opens in new tab)`}
                            >
                              Verify <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
