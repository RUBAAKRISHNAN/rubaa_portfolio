"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from "react";

gsap.registerPlugin(ScrollTrigger);

interface MotionContextValue {
  /** True when the visitor allows motion (no prefers-reduced-motion). */
  motionOk: boolean;
  scrollTo: (target: string | number | HTMLElement, opts?: { offset?: number; immediate?: boolean }) => void;
  lock: (locked: boolean) => void;
}

const MotionContext = createContext<MotionContextValue>({
  motionOk: false,
  scrollTo: () => {},
  lock: () => {},
});

export const useMotion = () => useContext(MotionContext);

const reducedQuery = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(reducedQuery);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(reducedQuery).matches,
    () => true,
  );
}

/** Native-scroll fallback offset; matches html { scroll-padding-top: 6rem }. */
const NAV_OFFSET = -96;

/**
 * Owns the single smooth-scroll instance and keeps GSAP ScrollTrigger in sync
 * with it (Lenis drives the scroll, GSAP's ticker drives Lenis). Also runs a
 * lightweight IntersectionObserver for [data-reveal] elements so simple
 * reveals do not need one ScrollTrigger each.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const motionOk = !reduced;
  const lenisRef = useRef<Lenis | null>(null);

  // Smooth scrolling (desktop pointer devices only; touch keeps native scroll).
  useEffect(() => {
    document.documentElement.dataset.motionReady = "1";
    if (!motionOk) {
      document.documentElement.classList.remove("motion-ok");
      return;
    }
    document.documentElement.classList.add("motion-ok");

    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.9 });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [motionOk]);

  // Cursor-following glow for every .spotlight surface (one delegated listener).
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.<HTMLElement>(".spotlight");
      if (!el) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointermove", onMove);
    };
  }, []);

  // In-page anchor links (#section or /#section on the home page) use Lenis.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement).closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      const hashIndex = href.indexOf("#");
      if (hashIndex === -1) return;
      const path = href.slice(0, hashIndex) || window.location.pathname;
      if (path !== window.location.pathname) return;
      const id = href.slice(hashIndex + 1);
      const target = id ? document.getElementById(id) : document.body;
      if (!target) return;
      e.preventDefault();
      scrollToImpl(target);
      history.replaceState(null, "", id ? `#${id}` : window.location.pathname);
      // Move focus for keyboard / screen-reader users.
      if (id) {
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  });

  function scrollToImpl(target: string | number | HTMLElement, opts: { offset?: number; immediate?: boolean } = {}) {
    if (lenisRef.current) {
      // Lenis already honours html { scroll-padding-top }, which clears the fixed nav.
      // A scroll requested from the open mobile menu (Lenis stopped, page locked):
      // unlock first, because Lenis.start() resets any animation begun while stopped.
      if (lenisRef.current.isStopped) {
        document.documentElement.style.overflow = "";
        lenisRef.current.start();
      }
      // Content height may have changed (e.g. project filters) — refresh Lenis's scroll limit first.
      lenisRef.current.resize();
      lenisRef.current.scrollTo(target, { offset: opts.offset ?? 0, immediate: opts.immediate, duration: 1.2, force: true });
      return;
    }
    const offset = opts.offset ?? (typeof target === "number" ? 0 : NAV_OFFSET);
    const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
    const top = typeof el === "number" ? el : el ? el.getBoundingClientRect().top + window.scrollY + offset : 0;
    window.scrollTo({ top, behavior: motionOk && !opts.immediate ? "smooth" : "auto" });
  }

  const value: MotionContextValue = {
    motionOk,
    scrollTo: scrollToImpl,
    lock: (locked) => {
      if (lenisRef.current) {
        if (locked) lenisRef.current.stop();
        else lenisRef.current.start();
      }
      document.documentElement.style.overflow = locked ? "hidden" : "";
    },
  };

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}

/**
 * Reveal-on-scroll for [data-reveal]. Render it inside each page (not the
 * layout): its effect then runs only after that page has hydrated, so it never
 * mutates server-rendered markup React has yet to hydrate.
 */
export function RevealObserver() {
  const { motionOk } = useMotion();

  useEffect(() => {
    const reveal = (el: Element) => el.setAttribute("data-revealed", "");
    if (!motionOk || !("IntersectionObserver" in window)) {
      document.querySelectorAll("[data-reveal]").forEach(reveal);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            reveal(entry.target);
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const scan = () => document.querySelectorAll("[data-reveal]:not([data-revealed])").forEach((el) => io.observe(el));
    scan();
    // Picks up client-rendered additions (e.g. project filter changes).
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    // Refresh trigger positions once fonts/images settle.
    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 600);
    return () => {
      io.disconnect();
      mo.disconnect();
      window.clearTimeout(refresh);
    };
  }, [motionOk]);

  return null;
}
