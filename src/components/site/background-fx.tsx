"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/components/site/motion-provider";
import type { AnimationIntensity } from "@/lib/types";

const COUNTS: Record<AnimationIntensity, number> = { low: 28, medium: 52, high: 80 };

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

/**
 * Page-wide ambient background: blurred CSS orbs + a sparse 2D-canvas particle
 * network. Deliberately not WebGL so it costs almost nothing next to the hero
 * scene. Throttled to ~30 fps, paused when hidden, static with reduced motion.
 */
export function BackgroundFx({
  enabled,
  intensity,
  highlight,
}: {
  enabled: boolean;
  intensity: AnimationIntensity;
  highlight: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!enabled || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const count = Math.round(COUNTS[intensity] * (mobile ? 0.5 : 1));
    const rgb = hexToRgb(highlight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pts = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.12,
      vy: (Math.random() - 0.5) * 0.12,
      r: Math.random() * 1.1 + 0.35,
      a: Math.random() * 0.5 + 0.2,
    }));
    const linkDist = mobile ? 90 : 130;

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < linkDist * linkDist) {
            ctx.strokeStyle = `rgba(${rgb}, ${0.07 * (1 - Math.sqrt(d2) / linkDist)})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = `rgba(${rgb}, ${p.a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const step = () => {
      for (const p of pts) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;
      }
    };

    let raf = 0;
    let last = 0;
    let running = false;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 33) return; // ~30 fps is plenty for slow drift
      last = t;
      step();
      draw();
    };
    const start = () => {
      if (running || reduced) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const onVisibility = () => (document.visibilityState === "visible" ? start() : stop());
    const onResize = () => {
      resize();
      draw();
    };

    draw();
    start();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, intensity, highlight, reduced]);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {/* warm aurora: a huge, heavily blurred conic gradient turning very slowly */}
      <div
        className={`absolute top-[-10%] left-1/2 h-[140vmax] w-[140vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.22] blur-[90px] ${enabled ? "animate-aurora" : ""}`}
        style={{
          backgroundImage:
            "conic-gradient(from 0deg, var(--accent), transparent 18%, var(--accent-2) 30%, transparent 46%, var(--accent-3) 60%, transparent 76%, var(--accent))",
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-10%,color-mix(in_oklab,var(--accent)_16%,transparent),transparent_70%)]" />
      <div
        className={`absolute -top-[10%] -left-[15%] h-[55vmax] w-[55vmax] rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--accent)_15%,transparent),transparent_65%)] ${enabled ? "animate-orb" : ""}`}
      />
      <div
        className={`absolute top-[35%] -right-[20%] h-[60vmax] w-[60vmax] rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--accent-2)_13%,transparent),transparent_65%)] ${enabled ? "animate-orb" : ""}`}
        style={{ animationDelay: "-8s" }}
      />
      <div
        className={`absolute -bottom-[20%] left-[20%] h-[45vmax] w-[45vmax] rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--accent-3)_10%,transparent),transparent_65%)] ${enabled ? "animate-orb" : ""}`}
        style={{ animationDelay: "-15s" }}
      />
      {/* film grain + vignette keep the gradients from looking flat or banded */}
      <div
        className="absolute inset-0 opacity-[0.07] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgb(0_0_0/0.55))]" />
      {enabled && <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />}
    </div>
  );
}
