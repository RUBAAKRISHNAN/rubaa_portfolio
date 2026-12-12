"use client";

import { Loader2, RotateCcw, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSettings } from "@/app/admin/actions";
import { useResultToast } from "@/components/admin/feedback";
import { ColorField, SelectField, TextField, Toggle } from "@/components/admin/fields";
import type { SiteSettings } from "@/lib/types";

const DEFAULT_COLORS = { accent_primary: "#ff7a3d", accent_secondary: "#ff3d7f", accent_highlight: "#ffc94d" };

export function SettingsForm({ initial }: { initial: SiteSettings }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const showResult = useResultToast();
  const router = useRouter();
  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await saveSettings(form);
      setErrors(res.ok ? {} : res.fieldErrors ?? {});
      if (showResult(res)) router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-6 xl:col-span-2">
        <section className="panel space-y-5 p-6">
          <h2 className="font-display text-base font-semibold text-white">SEO</h2>
          <TextField label="Website title" value={form.site_title} onChange={(v) => set("site_title", v)} error={errors.site_title} required maxLength={120} help="Browser tab and search result title." />
          <TextField label="Meta description" value={form.meta_description} onChange={(v) => set("meta_description", v)} error={errors.meta_description} multiline rows={3} maxLength={300} help="Shown under your title in search results (~155 characters ideal)." />
        </section>

        <section className="panel space-y-5 p-6">
          <h2 className="font-display text-base font-semibold text-white">Hero</h2>
          <TextField label="Hero title" value={form.hero_title} onChange={(v) => set("hero_title", v)} error={errors.hero_title} maxLength={160} help="The animated line under your name (e.g. Full Stack Developer)." />
          <TextField label="Hero subtitle" value={form.hero_subtitle} onChange={(v) => set("hero_subtitle", v)} error={errors.hero_subtitle} multiline rows={2} maxLength={300} />
        </section>

        <section className="panel space-y-5 p-6">
          <h2 className="font-display text-base font-semibold text-white">Animation</h2>
          <Toggle
            label="Background animation"
            description="3D hero scene and ambient particles. When off, a static design is shown (lighter on devices)."
            checked={form.background_animation}
            onChange={(v) => set("background_animation", v)}
          />
          <SelectField
            label="Animation intensity"
            value={form.animation_intensity}
            onChange={(v) => set("animation_intensity", v as SiteSettings["animation_intensity"])}
            options={[
              { value: "low", label: "Low — fewest particles, best for older devices" },
              { value: "medium", label: "Medium — balanced (recommended)" },
              { value: "high", label: "High — richest scene" },
            ]}
          />
          <p className="text-xs text-fg-subtle">Visitors who enable &ldquo;reduce motion&rdquo; in their OS always get a calm, static version.</p>
        </section>

        <section className="panel space-y-3 p-6">
          <h2 className="mb-2 font-display text-base font-semibold text-white">Visibility</h2>
          <Toggle label="Projects section" checked={form.show_projects} onChange={(v) => set("show_projects", v)} />
          <Toggle label="Download Resume button" description="Only appears when a resume is also published." checked={form.show_resume_button} onChange={(v) => set("show_resume_button", v)} />
          <Toggle label="Social links" checked={form.show_social_links} onChange={(v) => set("show_social_links", v)} />
        </section>
      </div>

      <div className="space-y-6">
        <section className="panel space-y-5 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white">Accent colours</h2>
            <button type="button" className="inline-flex items-center gap-1 text-xs text-fg-muted hover:text-white" onClick={() => setForm((f) => ({ ...f, ...DEFAULT_COLORS }))}>
              <RotateCcw size={12} /> Reset
            </button>
          </div>
          <ColorField label="Primary (ember)" value={form.accent_primary} onChange={(v) => set("accent_primary", v)} error={errors.accent_primary} />
          <ColorField label="Secondary (violet)" value={form.accent_secondary} onChange={(v) => set("accent_secondary", v)} error={errors.accent_secondary} />
          <ColorField label="Highlight (cyan)" value={form.accent_highlight} onChange={(v) => set("accent_highlight", v)} error={errors.accent_highlight} />

          <div aria-label="Colour preview" className="overflow-hidden rounded-xl border border-white/10 bg-bg p-5">
            <p className="font-mono text-[0.65rem] tracking-[0.2em] uppercase" style={{ color: form.accent_highlight }}>
              Live preview
            </p>
            <p
              className="mt-2 font-display text-2xl font-semibold tracking-tight"
              style={{ backgroundImage: `linear-gradient(100deg, ${form.accent_highlight}, ${form.accent_primary}, ${form.accent_secondary})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}
            >
              {form.hero_title || "Full Stack Developer"}
            </p>
            <span className="mt-4 inline-flex rounded-full px-4 py-2 text-sm font-semibold text-white" style={{ background: `linear-gradient(135deg, ${form.accent_primary}, ${form.accent_secondary})` }}>
              Explore Projects
            </span>
          </div>
        </section>

        <div className="sticky bottom-4">
          <button type="submit" className="btn btn-primary w-full" disabled={pending}>
            {pending ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
            {pending ? "Saving…" : "Save settings"}
          </button>
        </div>
      </div>
    </form>
  );
}
