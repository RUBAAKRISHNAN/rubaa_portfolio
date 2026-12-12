"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMotion } from "@/components/site/motion-provider";

interface GalleryImage {
  id: string;
  src: string;
  alt: string;
}

/** Screenshot grid with an accessible lightbox (native <dialog>: focus trap + Esc for free). */
export function ProjectGallery({ images }: { images: GalleryImage[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const { lock } = useMotion();

  const open = (i: number) => {
    setIndex(i);
    dialogRef.current?.showModal();
    lock(true);
  };
  const close = useCallback(() => {
    dialogRef.current?.close();
  }, []);
  const step = useCallback((d: number) => setIndex((i) => (i === null ? null : (i + d + images.length) % images.length)), [images.length]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    const onClose = () => {
      setIndex(null);
      lock(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    dlg.addEventListener("close", onClose);
    dlg.addEventListener("keydown", onKey);
    return () => {
      dlg.removeEventListener("close", onClose);
      dlg.removeEventListener("keydown", onKey);
    };
  }, [lock, step]);

  const current = index !== null ? images[index] : null;

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2">
        {images.map((img, i) => (
          <li key={img.id}>
            <button
              type="button"
              onClick={() => open(i)}
              className="group relative block aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-surface"
              aria-label={`Open screenshot ${i + 1}: ${img.alt}`}
            >
              <Image
                src={img.src}
                alt={img.alt}
                fill
                sizes="(min-width: 640px) 45vw, 100vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="m-auto h-[100dvh] max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-md"
        aria-label="Screenshot viewer"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        {current && (
          <div className="flex h-full w-full items-center justify-center p-4 sm:p-10" onClick={(e) => e.target === e.currentTarget && close()}>
            <figure className="relative h-full max-h-[85vh] w-full max-w-6xl">
              <Image src={current.src} alt={current.alt} fill sizes="100vw" className="object-contain" />
              <figcaption className="absolute -bottom-8 left-0 text-sm text-fg-muted">
                {current.alt} · {index! + 1}/{images.length}
              </figcaption>
            </figure>
            <button type="button" onClick={close} className="btn btn-ghost btn-icon absolute top-4 right-4" aria-label="Close viewer" autoFocus>
              <X size={18} />
            </button>
            {images.length > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} className="btn btn-ghost btn-icon absolute left-3 top-1/2 -translate-y-1/2" aria-label="Previous screenshot">
                  <ChevronLeft size={20} />
                </button>
                <button type="button" onClick={() => step(1)} className="btn btn-ghost btn-icon absolute right-3 top-1/2 -translate-y-1/2" aria-label="Next screenshot">
                  <ChevronRight size={20} />
                </button>
              </>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
