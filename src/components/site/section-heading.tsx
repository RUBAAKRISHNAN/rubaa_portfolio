import { cn } from "@/lib/utils";

export function SectionHeading({
  index,
  eyebrow,
  title,
  description,
  className,
  id,
}: {
  index: string;
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  className?: string;
  id?: string;
}) {
  return (
    <div className={cn("mb-14 grid gap-6 md:mb-20 md:grid-cols-12 md:items-end", className)}>
      <div className="md:col-span-7">
        <p className="eyebrow mb-5" data-reveal>
          <span className="text-fg-subtle">{index}</span>
          {eyebrow}
        </p>
        <h2 id={id} className="heading-xl" data-reveal style={{ "--reveal-delay": "0.08s" } as React.CSSProperties}>
          {title}
        </h2>
      </div>
      {description && (
        <p className="max-w-md text-base leading-relaxed text-fg-muted md:col-span-5 md:justify-self-end" data-reveal style={{ "--reveal-delay": "0.16s" } as React.CSSProperties}>
          {description}
        </p>
      )}
    </div>
  );
}
