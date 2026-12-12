"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/components/site/motion-provider";
import type { AnimationIntensity } from "@/lib/types";
import { cn } from "@/lib/utils";

const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    // Fall back to the static visual, but leave a trace for debugging.
    console.warn("Hero 3D scene failed; showing the static fallback instead.", error);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Static, GPU-free composition shown before / instead of the WebGL scene. */
function CssFallback({ dim }: { dim: boolean }) {
  return (
    <div className={cn("absolute inset-0 transition-opacity duration-1000", dim && "opacity-0")} aria-hidden="true">
      <div className="absolute top-1/2 left-1/2 aspect-square w-[min(80vw,560px)] max-md:opacity-40 -translate-x-1/2 -translate-y-[58%] md:left-[72%] md:-translate-y-1/2">
        <div className="absolute inset-[22%] rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--accent-2)_45%,transparent),transparent_70%)] blur-2xl" />
        <div className="animate-spin-slow absolute inset-[8%] rounded-full border border-[color-mix(in_oklab,var(--accent)_40%,transparent)] [transform:rotateX(70deg)]" />
        <div className="absolute inset-[2%] rounded-full border border-[color-mix(in_oklab,var(--accent-2)_30%,transparent)]" />
        <div className="absolute inset-[16%] rounded-full border border-dashed border-[color-mix(in_oklab,var(--accent-3)_25%,transparent)]" />
        {/* stacked tiers (frontend / backend / database), echoing the 3D tower */}
        <div className="animate-float absolute inset-[18%] [perspective:900px]">
          {[
            { top: "8%", c: "var(--accent-3)" },
            { top: "38%", c: "var(--accent)" },
            { top: "68%", c: "var(--accent-2)" },
          ].map((t) => (
            <div
              key={t.top}
              className="absolute inset-x-[6%] h-[22%] rounded-2xl border bg-[#140d09]/80 [transform:rotateX(58deg)_rotateZ(-32deg)]"
              style={{ top: t.top, borderColor: t.c, boxShadow: `0 0 40px -6px ${t.c}, inset 0 0 24px -8px ${t.c}` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function HeroVisual({
  colors,
  intensity,
  enabled,
}: {
  colors: { primary: string; secondary: string; highlight: string };
  intensity: AnimationIntensity;
  enabled: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Defer the WebGL bundle until the browser is idle after first paint.
  useEffect(() => {
    if (!enabled) return;
    const mobile = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    const lowMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    if (!supportsWebGL() || (lowMemory !== undefined && lowMemory < 2)) return;
    const start = () => {
      setIsMobile(mobile);
      setLoad(true);
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1800 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(start, 600);
    return () => clearTimeout(t);
  }, [enabled]);

  const showScene = load && !failed;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <CssFallback dim={showScene && ready} />
      {showScene && (
        <div className={cn("absolute inset-0 transition-opacity duration-[1600ms] ease-out", ready ? (isMobile ? "opacity-30" : "opacity-100") : "opacity-0")}>
          <SceneBoundary onError={() => setFailed(true)}>
            <HeroScene colors={colors} intensity={intensity} still={reduced} isMobile={isMobile} onReady={() => setReady(true)} />
          </SceneBoundary>
        </div>
      )}
    </div>
  );
}
