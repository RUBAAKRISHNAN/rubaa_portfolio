import Image from "next/image";
import { mediaUrl } from "@/lib/env";
import type { Project } from "@/lib/types";
import { ArtDefs, ProjectArt, pickMotif } from "@/components/site/project-art";
import { cn, hashString, initials, seededRandom } from "@/lib/utils";

/**
 * Project artwork: the uploaded thumbnail when there is one; otherwise a themed
 * illustration picked from the project's own words (see project-art.tsx), and
 * failing that an abstract generative composition derived from the slug.
 */
export function ProjectCover({
  project,
  className,
  sizes = "(min-width: 1024px) 60vw, 100vw",
  priority = false,
}: {
  project: Pick<Project, "slug" | "title" | "category" | "thumbnail_path" | "tech_stack"> & { summary?: string };
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const src = mediaUrl(project.thumbnail_path);
  if (src) {
    return (
      <div className={cn("relative overflow-hidden bg-surface", className)}>
        <Image src={src} alt={`${project.title} preview`} fill sizes={sizes} priority={priority} className="object-cover object-top" />
      </div>
    );
  }
  return <GenerativeCover project={project} className={className} />;
}

function GenerativeCover({
  project,
  className,
}: {
  project: Pick<Project, "slug" | "title" | "category" | "tech_stack"> & { summary?: string };
  className?: string;
}) {
  const motif = pickMotif(`${project.slug} ${project.title} ${project.summary ?? ""} ${project.category}`);
  const seed = hashString(project.slug);
  const rand = seededRandom(seed);
  const variant = seed % 3;
  const angle = Math.round(rand() * 360);
  const id = `c${seed.toString(36)}`;
  const cx = 280 + rand() * 240;
  const cy = 120 + rand() * 160;

  // Motif per variant: orbit rings, isometric stack, or wave field.
  const rings = Array.from({ length: 6 }, (_, i) => ({ r: 40 + i * 34 + rand() * 8, o: 0.5 - i * 0.07 }));
  const stack = Array.from({ length: 4 }, (_, i) => i);
  const waves = Array.from({ length: 9 }, (_, i) => i);
  const dots = Array.from({ length: 26 }, () => ({ x: rand() * 800, y: rand() * 450, r: rand() * 1.6 + 0.4, o: rand() * 0.6 + 0.2 }));

  return (
    <div className={cn("relative overflow-hidden bg-surface", className)} role="img" aria-label={`${project.title} — ${project.category} project artwork`}>
      <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-bg`} gradientTransform={`rotate(${angle} 0.5 0.5)`}>
            <stop offset="0" stopColor="#0b0806" />
            <stop offset="1" stopColor="#1a120d" />
          </linearGradient>
          <radialGradient id={`${id}-glow`} cx={cx / 800} cy={cy / 450} r="0.6">
            <stop offset="0" style={{ stopColor: "var(--accent-2)" }} stopOpacity="0.55" />
            <stop offset="0.45" style={{ stopColor: "var(--accent)" }} stopOpacity="0.18" />
            <stop offset="1" style={{ stopColor: "var(--accent)" }} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-line`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "var(--accent-3)" }} />
            <stop offset="0.5" style={{ stopColor: "var(--accent)" }} />
            <stop offset="1" style={{ stopColor: "var(--accent-2)" }} />
          </linearGradient>
          <ArtDefs id={id} />
          <pattern id={`${id}-grid`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="white" strokeOpacity="0.045" />
          </pattern>
        </defs>
        <rect width="800" height="450" fill={`url(#${id}-bg)`} />
        <rect width="800" height="450" fill={`url(#${id}-grid)`} />
        <rect width="800" height="450" fill={`url(#${id}-glow)`} />
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="white" opacity={d.o * 0.5} />
        ))}

        {motif && <ProjectArt motif={motif} id={id} />}

        {!motif && variant === 0 &&
          rings.map((ring, i) => (
            <ellipse
              key={i}
              cx={cx}
              cy={cy}
              rx={ring.r * 1.35}
              ry={ring.r * 0.55}
              fill="none"
              stroke={`url(#${id}-line)`}
              strokeOpacity={Math.max(ring.o, 0.08)}
              strokeWidth={i === 0 ? 2 : 1}
              transform={`rotate(${-18 + i * 4} ${cx} ${cy})`}
            />
          ))}

        {!motif && variant === 1 &&
          stack.map((i) => {
            const y = cy + 70 - i * 42;
            const w = 150;
            return (
              <g key={i} opacity={0.35 + i * 0.18}>
                <path
                  d={`M${cx} ${y - 36} L${cx + w} ${y} L${cx} ${y + 36} L${cx - w} ${y} Z`}
                  fill="rgb(255 255 255 / 0.03)"
                  stroke={`url(#${id}-line)`}
                  strokeWidth="1.2"
                />
              </g>
            );
          })}

        {!motif && variant === 2 &&
          waves.map((i) => {
            const y = 120 + i * 26;
            const amp = 18 + rand() * 26;
            const ph = rand() * 200;
            return (
              <path
                key={i}
                d={`M0 ${y} C ${200 + ph} ${y - amp}, ${400 - ph} ${y + amp}, 800 ${y - amp / 2}`}
                fill="none"
                stroke={`url(#${id}-line)`}
                strokeOpacity={0.12 + (i % 3) * 0.12}
                strokeWidth="1.1"
              />
            );
          })}

      </svg>

      {!motif && (
        <span className="pointer-events-none absolute right-[6%] bottom-[2%] font-display text-[clamp(2.5rem,8vw,6rem)] leading-none font-semibold tracking-tighter text-white/[0.06] select-none">
          {initials(project.title)}
        </span>
      )}
    </div>
  );
}
