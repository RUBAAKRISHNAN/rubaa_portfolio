import { Braces, Database, Layers, Server, Wrench, type LucideIcon } from "lucide-react";
import { TechGlyph } from "@/components/icons";
import { SectionHeading } from "@/components/site/section-heading";
import type { Skill, SkillCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

const CATEGORIES: Array<{ key: SkillCategory; label: string; blurb: string; icon: LucideIcon; span: string }> = [
  { key: "frontend", label: "Frontend", blurb: "Interfaces people enjoy using", icon: Layers, span: "sm:col-span-2" },
  { key: "backend", label: "Backend", blurb: "APIs and server logic", icon: Server, span: "" },
  { key: "database", label: "Database", blurb: "Relational & document stores", icon: Database, span: "" },
  { key: "programming", label: "Programming", blurb: "Languages & fundamentals", icon: Braces, span: "" },
  { key: "tools", label: "Tools", blurb: "Workflow & collaboration", icon: Wrench, span: "" },
  { key: "other", label: "Other", blurb: "Also in the toolbox", icon: Layers, span: "" },
];

export function Skills({ skills }: { skills: Skill[] }) {
  const groups = CATEGORIES.map((c) => ({ ...c, items: skills.filter((s) => s.category === c.key) })).filter((g) => g.items.length > 0);
  if (groups.length === 0) return null;
  // Every tool gets its turn to glow, one after another across all groups.
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const step = 0.75;
  const order = new Map(groups.flatMap((g) => g.items).map((s, i) => [s.id, i]));

  return (
    <section id="skills" className="section" aria-labelledby="skills-title">
      <div className="container-page">
        <SectionHeading
          id="skills-title"
          index="02"
          eyebrow="Skills"
          title={
            <>
              The stack I <span className="text-gradient-accent">build with.</span>
            </>
          }
          description="Technologies I use across the frontend, backend and data layers — grouped by where they sit in the stack."
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((group, gi) => {
            const Icon = group.icon;
            const wide = group.span && groups.length > 2;
            return (
              <article
                key={group.key}
                data-reveal
                style={{ "--reveal-delay": `${gi * 0.06}s` } as React.CSSProperties}
                className={cn("panel spotlight group relative overflow-hidden p-6 sm:p-7", wide && group.span)}
              >
                <div
                  className="pointer-events-none absolute -top-24 -right-24 h-48 w-48 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--accent-2)_25%,transparent),transparent_70%)] opacity-50 transition-opacity duration-500 group-hover:opacity-100"
                  aria-hidden="true"
                />
                <header className="mb-6 flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-xl font-semibold tracking-tight text-white">{group.label}</h3>
                    <p className="mt-1 text-sm text-fg-muted">{group.blurb}</p>
                  </div>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-accent-3 transition-transform duration-500 group-hover:rotate-12">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                </header>
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2.5">
                  {group.items.map((skill) => (
                    <li
                      key={skill.id}
                      style={{ "--glow-delay": `${(order.get(skill.id) ?? 0) * step}s`, "--glow-cycle": `${total * step}s` } as React.CSSProperties}
                      className="tool-chip flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[color-mix(in_oklab,var(--accent)_45%,transparent)] hover:bg-white/[0.05]"
                    >
                      <span className="tool-icon inline-flex shrink-0">
                        <TechGlyph name={skill.name} icon={skill.icon} size={20} colored className="text-white/85" />
                      </span>
                      <span className="min-w-0 text-sm leading-tight font-medium [overflow-wrap:normal] text-fg">{skill.name}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
