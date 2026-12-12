import type { SVGProps } from "react";
import { siGithub } from "simple-icons";
import { resolveTechIcon } from "@/lib/tech-icons";
import { cn } from "@/lib/utils";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function GithubIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" {...props}>
      <path d={siGithub.path} />
    </svg>
  );
}

/** LinkedIn mark (drawn locally — the brand is not part of Simple Icons). */
export function LinkedinIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" {...props}>
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h3.96V21H3V9.75Zm6.46 0h3.8v1.54h.05c.53-1 1.82-2.05 3.75-2.05 4.01 0 4.75 2.64 4.75 6.07V21h-3.96v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.7V21H9.46V9.75Z" />
    </svg>
  );
}

/** Technology glyph from Simple Icons, or a monogram tile when no icon exists. */
export function TechGlyph({ name, icon, size = 18, colored = false, className }: { name: string; icon?: string; size?: number; colored?: boolean; className?: string }) {
  const glyph = resolveTechIcon(name, icon);
  if (!glyph) {
    const letters = name.replace(/[^A-Za-z0-9+#]/g, "").slice(0, 2).toUpperCase() || "•";
    return (
      <span
        aria-hidden="true"
        className={cn("inline-flex items-center justify-center rounded-md font-mono font-semibold text-accent-3", className)}
        style={{ width: size, height: size, fontSize: size * 0.48, border: "1px solid color-mix(in oklab, var(--accent-3) 40%, transparent)" }}
      >
        {letters}
      </span>
    );
  }
  // Very dark brand colours (e.g. Express, GitHub) are lifted for the dark UI.
  const hex = `#${glyph.hex}`;
  const dark = parseInt(glyph.hex, 16) < 0x333333;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={className} fill={colored && !dark ? hex : "currentColor"}>
      <path d={glyph.path} />
    </svg>
  );
}
