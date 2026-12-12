"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMotion } from "@/components/site/motion-provider";
import { cn, initials } from "@/lib/utils";

export interface NavItem {
  id: string;
  label: string;
}

export function Nav({ items, name }: { items: NavItem[]; name: string }) {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("home");
  const [open, setOpen] = useState(false);
  const { lock } = useMotion();
  const menuButton = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Active-section tracking: the section crossing the upper third of the viewport wins.
  useEffect(() => {
    if (!onHome) return;
    const sections = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [items, onHome]);

  // Mobile sheet: lock scroll, close on Escape, move focus in and back out.
  useEffect(() => {
    lock(open);
    if (!open) return;
    firstLink.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const href = (id: string) => (onHome ? `#${id}` : `/#${id}`);

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:pt-4">
      <nav
        aria-label="Primary"
        className={cn(
          "flex w-full max-w-5xl items-center justify-between gap-4 rounded-full px-3 py-2 transition-all duration-500 sm:px-4",
          scrolled || !onHome ? "glass bg-[rgb(14_10_8_/_0.88)] shadow-[0_10px_40px_-15px_rgb(0_0_0_/_0.8)]" : "border border-transparent",
        )}
      >
        <Link href={onHome ? "#home" : "/"} className="group flex items-center gap-2.5 rounded-full pr-2" aria-label={`${name} — home`}>
          <span className="relative grid h-9 w-9 place-items-center rounded-full bg-[linear-gradient(135deg,var(--accent),var(--accent-2))] font-display text-[0.7rem] font-semibold text-white shadow-[0_0_20px_-4px_var(--accent)] transition-transform duration-500 group-hover:rotate-[20deg]">
            {initials(name)}
          </span>
          <span className="hidden font-display text-sm font-medium tracking-tight sm:inline">{name.split(" ")[0]}</span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {items.map((item) => {
            const isActive = onHome && active === item.id;
            return (
              <li key={item.id}>
                <a
                  href={href(item.id)}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "relative rounded-full px-3.5 py-2 text-sm transition-colors duration-300",
                    isActive ? "text-white" : "text-fg-muted hover:text-white",
                  )}
                >
                  {isActive && (
                    <span className="absolute inset-0 -z-10 rounded-full border border-white/10 bg-white/[0.06]" aria-hidden="true" />
                  )}
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2">
          <a href={href("contact")} className="btn btn-primary btn-sm hidden sm:inline-flex">
            Let&apos;s talk
          </a>
          <button
            ref={menuButton}
            type="button"
            className="btn btn-ghost btn-icon md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {/* Mobile sheet */}
      <div
        id="mobile-menu"
        className={cn(
          "fixed inset-0 -z-10 bg-[rgb(4_5_10_/_0.92)] backdrop-blur-xl transition-opacity duration-500 md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        aria-hidden={!open}
        inert={!open}
      >
        <ul className="flex h-full flex-col justify-center gap-2 px-8">
          {items.map((item, i) => (
            <li
              key={item.id}
              className="transition-all duration-500"
              style={{ transitionDelay: open ? `${80 + i * 50}ms` : "0ms", opacity: open ? 1 : 0, transform: open ? "none" : "translateY(16px)" }}
            >
              <a
                ref={i === 0 ? firstLink : undefined}
                href={href(item.id)}
                onClick={() => setOpen(false)}
                className="flex items-baseline gap-4 py-2 font-display text-3xl font-medium tracking-tight"
              >
                <span className="font-mono text-xs text-accent-3">0{i + 1}</span>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
