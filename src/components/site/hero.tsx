"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ArrowDown, ArrowUpRight, Download, Mail } from "lucide-react";
import { useRef } from "react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import { useMotion } from "@/components/site/motion-provider";
import { HeroVisual } from "@/components/three/hero-visual";
import type { Profile, SiteSettings } from "@/lib/types";

gsap.registerPlugin(useGSAP);

const SCRAMBLE = "!<>-_\\/[]{}=+*^?#01";

/**
 * Splits a word into per-letter spans for the reveal (screen readers get the
 * plain text from the h1's aria-label). background-clip:text cannot paint
 * through transformed inline-blocks, so each letter gets a solid colour
 * stepped along the gradient instead — it reads as a gradient and animates safely.
 */
function Letters({ text, from, to }: { text: string; from: string; to: string }) {
  const chars = Array.from(text);
  const last = Math.max(chars.length - 1, 1);
  return (
    <>
      {chars.map((ch, i) => (
        <span
          key={i}
          className="hero-letter inline-block will-change-transform"
          aria-hidden="true"
          style={{ color: `color-mix(in oklab, ${from}, ${to} ${Math.round((i / last) * 100)}%)` }}
        >
          {ch === " " ? "\u00a0" : ch}
        </span>
      ))}
    </>
  );
}

export function Hero({ profile, settings, hasResume }: { profile: Profile; settings: SiteSettings; hasResume: boolean }) {
  const root = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const { motionOk } = useMotion();

  const name = profile.full_name.toUpperCase();
  const words = name.split(" ");
  const title = (settings.hero_title || profile.title).toUpperCase();
  const subtitle = settings.hero_subtitle || profile.tagline;
  const intro = profile.about.split(/(?<=\.)\s/)[0] ?? "";
  const showResume = settings.show_resume_button && hasResume;
  const showSocial = settings.show_social_links;

  useGSAP(
    () => {
      if (!motionOk) {
        gsap.set(".hero-intro", { autoAlpha: 1 });
        return;
      }
      const tl = gsap.timeline({ defaults: { ease: "expo.out" }, delay: 0.15 });
      tl.set(".hero-intro", { autoAlpha: 1 })
        .from(".hero-greeting", { y: 20, autoAlpha: 0, duration: 0.9 })
        .from(".hero-letter", { yPercent: 115, rotate: 8, autoAlpha: 0, duration: 1.3, stagger: 0.035 }, "-=0.6")
        .from(".hero-title-wrap", { autoAlpha: 0, duration: 0.4 }, "-=0.9")
        .add(() => scramble(titleRef.current, title), "<")
        .from(".hero-sub", { y: 24, autoAlpha: 0, duration: 1, stagger: 0.12 }, "-=0.5")
        .from(".hero-cta > *", { y: 18, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, "-=0.7")
        .from(".hero-aside", { autoAlpha: 0, duration: 1.2 }, "-=0.6");
    },
    { scope: root, dependencies: [motionOk] },
  );

  return (
    <section id="home" ref={root} className="relative flex min-h-[100svh] items-center overflow-hidden pt-28 pb-20">
      <HeroVisual
        enabled={settings.background_animation}
        intensity={settings.animation_intensity}
        colors={{ primary: settings.accent_primary, secondary: settings.accent_secondary, highlight: settings.accent_highlight }}
      />
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      {/* Readability scrim behind the copy */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-full bg-[linear-gradient(90deg,rgb(4_5_10_/_0.85)_0%,rgb(4_5_10_/_0.45)_45%,transparent_75%)] max-md:bg-[linear-gradient(180deg,transparent_25%,rgb(4_5_10_/_0.75)_60%)]"
        aria-hidden="true"
      />

      <div className="hero-intro container-page relative z-10">
        <div className="max-w-5xl">
          <p className="hero-greeting mb-6 flex flex-wrap items-center gap-3 font-mono text-xs tracking-[0.25em] text-fg-muted uppercase sm:text-sm">
            {profile.open_to_work && (
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-1 text-[0.7rem] tracking-[0.15em] text-emerald-300">
                <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Open to opportunities
              </span>
            )}
            <span>Hi, I&apos;m</span>
          </p>

          <h1 aria-label={`Hi, I'm ${profile.full_name}. ${profile.title}.`} className="font-display leading-[0.95] font-semibold tracking-[-0.04em]">
            {/* Sized so the longest word (13 letters in Unbounded ≈ 11.4em) always fits on one line. */}
            <span className="block text-[min(6.4rem,calc((100vw-2.5rem)/12.2))] lg:text-[min(5rem,4.6vw)]">
              {words.map((word, i) => (
                <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom whitespace-nowrap">
                  {i === words.length - 1 ? (
                    <Letters text={`${word}.`} from="var(--accent-3)" to="var(--accent-2)" />
                  ) : (
                    <Letters text={word} from="#ffffff" to="color-mix(in oklab, var(--accent) 45%, #ffffff)" />
                  )}
                  {i < words.length - 1 && <span aria-hidden="true">&nbsp;</span>}
                </span>
              ))}
            </span>
            <span className="hero-title-wrap mt-5 flex items-center gap-4 text-[clamp(0.8rem,2.2vw,1.4rem)] font-medium tracking-[0.16em] whitespace-nowrap text-fg sm:mt-7 sm:tracking-[0.3em]">
              <span className="h-px w-10 bg-[linear-gradient(90deg,var(--accent-3),transparent)] sm:w-16" aria-hidden="true" />
              <span ref={titleRef} aria-hidden="true" className="font-mono">
                {title}
              </span>
            </span>
          </h1>

          {subtitle && (
            <p className="hero-sub mt-8 max-w-2xl font-display text-[clamp(1.15rem,2.4vw,1.75rem)] leading-snug font-normal tracking-tight text-white/90">
              &ldquo;{subtitle}&rdquo;
            </p>
          )}
          {intro && <p className="hero-sub mt-4 max-w-xl text-base leading-relaxed text-fg-muted sm:text-lg">{intro}</p>}

          <div className="hero-cta mt-10 flex flex-wrap items-center gap-3">
            {settings.show_projects && (
              <a href="#projects" className="btn btn-primary">
                Explore Projects
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            )}
            {showResume && (
              <a href="/api/resume" className="btn btn-ghost" target="_blank" rel="nofollow noopener">
                <Download size={17} aria-hidden="true" />
                Download Resume
              </a>
            )}
            <a href="#contact" className="btn btn-ghost">
              <Mail size={17} aria-hidden="true" />
              Contact Me
            </a>
          </div>

          {showSocial && (
            <ul className="hero-cta mt-8 flex items-center gap-2" aria-label="Social links">
              {profile.github_url && (
                <li>
                  <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-icon" aria-label="GitHub profile (opens in new tab)">
                    <GithubIcon size={18} />
                  </a>
                </li>
              )}
              {profile.linkedin_url && (
                <li>
                  <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-icon" aria-label="LinkedIn profile (opens in new tab)">
                    <LinkedinIcon size={17} />
                  </a>
                </li>
              )}
              {profile.email && (
                <li>
                  <a href={`mailto:${profile.email}`} className="btn btn-ghost btn-icon" aria-label={`Email ${profile.email}`}>
                    <Mail size={17} aria-hidden="true" />
                  </a>
                </li>
              )}
            </ul>
          )}
        </div>
      </div>

      <a
        href="#about"
        className="hero-aside absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 font-mono text-[0.65rem] tracking-[0.3em] text-fg-subtle uppercase transition-colors hover:text-white sm:flex"
      >
        Scroll
        <span className="grid h-9 w-6 place-items-start justify-center rounded-full border border-white/15 pt-1.5">
          <ArrowDown size={12} className="animate-float" aria-hidden="true" />
        </span>
      </a>
    </section>
  );
}

/** Decodes the developer title from random glyphs into the final text. */
function scramble(el: HTMLElement | null, finalText: string) {
  if (!el) return;
  const len = finalText.length;
  const state = { p: 0 };
  gsap.to(state, {
    p: 1,
    duration: 1.4,
    ease: "power2.out",
    onUpdate() {
      const revealed = Math.floor(state.p * len);
      let out = finalText.slice(0, revealed);
      for (let i = revealed; i < len; i++) {
        out += finalText[i] === " " ? " " : SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)];
      }
      el.textContent = out;
    },
    onComplete() {
      el.textContent = finalText;
    },
  });
}
