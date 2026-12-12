"use client";

import { ArrowUpRight, ChevronDown, Code2, ExternalLink, Star } from "lucide-react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useMemo, useRef, useState } from "react";
import { GithubIcon, TechGlyph } from "@/components/icons";
import { useMotion } from "@/components/site/motion-provider";
import { ProjectCover } from "@/components/site/project-cover";
import { SectionHeading } from "@/components/site/section-heading";
import { TiltCard } from "@/components/site/tilt-card";
import type { Project } from "@/lib/types";
import { cn, liveLinkLabel } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

/**
 * Projects as a scroll-driven journey: a vertical line fills as you scroll,
 * each step's node lights up when reached, and cards alternate sides on
 * desktop (single column with the line on the left on phones).
 */
export function Projects({ projects }: { projects: Project[] }) {
  const { motionOk } = useMotion();
  const listRef = useRef<HTMLOListElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const ordered = useMemo(() => [...projects].sort((a, b) => a.sort_order - b.sort_order), [projects]);

  useEffect(() => {
    const list = listRef.current;
    const fill = fillRef.current;
    if (!list || !fill) return;
    const steps = Array.from(list.querySelectorAll<HTMLElement>("[data-step]"));
    steps.forEach((el) => el.removeAttribute("data-active"));
    if (!motionOk) {
      fill.style.height = "100%";
      // Without scroll animation there is no "current" step: show all at full strength.
      steps.forEach((el) => el.setAttribute("data-active", ""));
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        fill,
        { height: "0%" },
        { height: "100%", ease: "none", scrollTrigger: { trigger: list, start: "top 65%", end: "bottom 65%", scrub: 0.6 } },
      );
      // Exactly one step is "current": the last one whose top has crossed the
      // reading line (60% of the viewport). Recomputed from live layout on every
      // update, so late-loading images can't leave a stale step lit.
      let current = -2;
      const update = (inRange: boolean) => {
        let idx = -1;
        if (inRange) {
          const line = window.innerHeight * 0.6;
          steps.forEach((el, i) => {
            if (el.getBoundingClientRect().top <= line) idx = i;
          });
        }
        if (idx === current) return;
        current = idx;
        steps.forEach((el, i) => (i === idx ? el.setAttribute("data-active", "") : el.removeAttribute("data-active")));
      };
      ScrollTrigger.create({
        trigger: list,
        start: "top 60%",
        end: "bottom 40%",
        onUpdate: (self) => update(self.isActive),
        onToggle: (self) => update(self.isActive),
        onRefresh: (self) => update(self.isActive),
      });
    });
    return () => ctx.revert();
  }, [motionOk, ordered]);

  if (ordered.length === 0) return null;

  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <div className="container-page">
        <SectionHeading
          id="projects-title"
          index="03"
          eyebrow="Projects"
          title={
            <>
              The build <span className="text-gradient-accent">journey.</span>
            </>
          }
          description="Products, tools and research I've built, step by step: from security tooling and full-stack apps to browser extensions and machine-learning research."
        />

        <div className="relative">
          {/* the journey line */}
          <div className="pointer-events-none absolute top-0 bottom-0 left-5 w-px -translate-x-1/2 bg-white/10 md:left-1/2" aria-hidden="true">
            <div
              ref={fillRef}
              className="absolute top-0 left-0 w-full bg-[linear-gradient(to_bottom,var(--accent-3),var(--accent),var(--accent-2))] shadow-[0_0_14px_var(--accent)]"
              style={{ height: motionOk ? "0%" : "100%" }}
            >
              <span className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow-[0_0_18px_4px_var(--accent)]" />
            </div>
          </div>

          <ol ref={listRef} className="space-y-16 md:space-y-24">
          {ordered.map((project, i) => {
            const right = i % 2 === 1;
            return (
              <li key={project.id} data-step className="group/step relative pl-14 md:grid md:grid-cols-2 md:gap-x-24 md:pl-0">
                {/* step node */}
                <span
                  className="absolute top-8 left-5 z-10 grid h-11 w-11 -translate-x-1/2 place-items-center rounded-full border border-white/15 bg-[#100c09] font-mono text-xs text-fg-subtle transition-all duration-500 group-data-[active]/step:border-[color-mix(in_oklab,var(--accent)_70%,transparent)] group-data-[active]/step:text-white group-data-[active]/step:shadow-[0_0_0_6px_color-mix(in_oklab,var(--accent)_14%,transparent),0_0_28px_var(--accent)] md:left-1/2"
                  aria-hidden="true"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>

                {/* the opposite side: step marker (desktop) */}
                <div
                  className={cn(
                    "hidden flex-col justify-start pt-4 transition-all duration-700 md:row-start-1 md:flex",
                    right ? "items-end text-right md:col-start-1" : "items-start md:col-start-2",
                    "opacity-40 group-data-[active]/step:opacity-100",
                  )}
                  aria-hidden="true"
                >
                  <span className="font-display text-[clamp(4.5rem,8vw,7.5rem)] leading-none font-semibold tracking-tighter text-transparent [-webkit-text-stroke:1px_rgb(255_255_255/0.22)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="mt-4 font-mono text-xs tracking-[0.22em] text-accent-3 uppercase">{project.category}</span>
                  {project.period && <span className="mt-1 font-mono text-xs text-fg-subtle">{project.period}</span>}
                  <span className={cn("mt-5 flex flex-wrap gap-2", right && "justify-end")}>
                    {project.tech_stack.slice(0, 5).map((t) => (
                      <span key={t} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.03]" title={t}>
                        <TechGlyph name={t} size={16} colored />
                      </span>
                    ))}
                  </span>
                </div>

                {/* the card */}
                <div
                  className={cn(
                    "rounded-[1.5rem] transition-[box-shadow] duration-700 md:row-start-1 group-data-[active]/step:shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent)_55%,transparent),0_0_60px_-12px_var(--accent)]",
                    right ? "md:col-start-2" : "md:col-start-1",
                  )}
                  data-reveal
                >
                  <ProjectCard project={project} featured={project.is_featured} />
                </div>
              </li>
            );
          })}
          </ol>
        </div>
      </div>
    </section>
  );
}

function ProjectCard({ project, featured }: { project: Project; featured: boolean }) {
  const [showTech, setShowTech] = useState(false);
  const techId = `tech-${project.id}`;
  return (
    <TiltCard className="h-full rounded-[1.5rem]">
      <article className="group panel relative flex h-full flex-col overflow-hidden rounded-[1.5rem] transition-colors duration-500 hover:border-[color-mix(in_oklab,var(--accent)_40%,transparent)]">
        <div className="relative overflow-hidden">
          <ProjectCover
            project={project}
            className="aspect-[16/9] w-full transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
            sizes="(min-width: 768px) 45vw, 100vw"
          />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0d0a08] to-transparent" aria-hidden="true" />
          <div className="absolute top-4 right-4 flex gap-2">
            {featured && (
              <span className="chip border-white/15 bg-[#100c09]/80 text-amber-200 backdrop-blur-md">
                <Star size={12} className="fill-amber-300 text-amber-300" aria-hidden="true" />
                Featured
              </span>
            )}
          </div>
        </div>

        <div className="relative flex flex-1 flex-col p-6 sm:p-7">
          <p className="mb-2 font-mono text-xs tracking-[0.18em] text-accent-3 uppercase">
            {project.category}
            {project.period && <span className="text-fg-subtle"> · {project.period}</span>}
          </p>
          <h3 className="font-display text-[clamp(1.25rem,5.6vw,1.5rem)] font-semibold tracking-tight [overflow-wrap:anywhere] text-white">
            <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {project.title}
            </Link>
          </h3>
          {project.summary && <p className="mt-3 leading-relaxed text-fg-muted">{project.summary}</p>}

          {project.tech_stack.length > 0 && (
            // z-10 keeps the toggle above the card's stretched "case study" link.
            <div className="relative z-10 mt-5">
              <button
                type="button"
                onClick={() => setShowTech((v) => !v)}
                aria-expanded={showTech}
                aria-controls={techId}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  showTech ? "border-[color-mix(in_oklab,var(--accent)_50%,transparent)] bg-white/[0.06] text-white" : "border-line-strong text-fg-muted hover:border-white/30 hover:text-white",
                )}
              >
                <Code2 size={14} aria-hidden="true" />
                Tech stack
                <span className="font-mono text-fg-subtle">{project.tech_stack.length}</span>
                <ChevronDown size={14} className={cn("transition-transform duration-300", showTech && "rotate-180")} aria-hidden="true" />
              </button>
              <div
                id={techId}
                className={cn("grid transition-[grid-template-rows,opacity] duration-400 ease-out", showTech ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
                inert={!showTech}
              >
                <div className="min-h-0 overflow-hidden">
                  <ul className="flex flex-wrap gap-1.5 pt-3" aria-label={`${project.title} technologies`}>
                    {project.tech_stack.map((t) => (
                      <li key={t} className="chip text-[0.72rem] text-fg">
                        <TechGlyph name={t} size={13} colored />
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
            <span className="inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap text-white transition-colors group-hover:text-accent-3">
              View case study
              <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </span>
            {/* Live site first; the repo is the fallback (or a secondary icon). */}
            <div className="relative z-10 flex items-center gap-2">
              {project.live_url ? (
                <>
                  {project.github_url && (
                    <a
                      href={project.github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-icon h-9 w-9"
                      aria-label={`${project.title} source code on GitHub (opens in new tab)`}
                    >
                      <GithubIcon size={16} />
                    </a>
                  )}
                  <a
                    href={project.live_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary h-9 px-4 text-sm"
                    aria-label={`${project.title}: ${liveLinkLabel(project.live_url)} (opens in new tab)`}
                  >
                    {liveLinkLabel(project.live_url)}
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </>
              ) : (
                project.github_url && (
                  <a
                    href={project.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ghost h-9 px-4 text-sm"
                    aria-label={`${project.title} source code on GitHub (opens in new tab)`}
                  >
                    <GithubIcon size={15} />
                    GitHub
                  </a>
                )
              )}
            </div>
          </div>
        </div>
      </article>
    </TiltCard>
  );
}
