"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useMotion } from "@/components/site/motion-provider";
import { cn } from "@/lib/utils";

export function ScrollToTop() {
  const [show, setShow] = useState(false);
  const [progress, setProgress] = useState(0);
  const { scrollTo } = useMotion();

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setShow(window.scrollY > 700);
        setProgress(max > 0 ? window.scrollY / max : 0);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const circumference = 2 * Math.PI * 21;

  return (
    <button
      type="button"
      onClick={() => {
        scrollTo(0, { offset: 0 });
        document.getElementById("home")?.focus({ preventScroll: true });
      }}
      aria-label="Scroll to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      className={cn(
        "glass fixed right-4 bottom-4 z-40 grid h-12 w-12 place-items-center rounded-full text-white transition-all duration-500 hover:scale-105 sm:right-6 sm:bottom-6",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="2" />
        <circle
          cx="24"
          cy="24"
          r="21"
          fill="none"
          stroke="var(--accent-3)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
        />
      </svg>
      <ArrowUp size={17} aria-hidden="true" />
    </button>
  );
}
