import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="relative grid min-h-[100dvh] place-items-center overflow-hidden px-6">
      <div className="grid-bg pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--accent-2)_30%,transparent),transparent_70%)]"
        aria-hidden="true"
      />
      <div className="relative text-center">
        <p className="eyebrow mb-6 justify-center">Error 404</p>
        <h1 className="font-display text-[clamp(5rem,22vw,13rem)] leading-none font-semibold tracking-tighter">
          <span className="text-gradient">4</span>
          <span className="text-gradient-accent">0</span>
          <span className="text-gradient">4</span>
        </h1>
        <p className="mx-auto mt-6 max-w-md text-lg text-fg-muted">
          This page drifted out of orbit. The link may be broken, or the page may have been moved.
        </p>
        <Link href="/" className="btn btn-primary mt-10">
          <ArrowLeft size={17} aria-hidden="true" />
          Back to home
        </Link>
      </div>
    </main>
  );
}
