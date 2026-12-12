"use client";

import { Loader2, MapPin, Save } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveProfile } from "@/app/admin/actions";
import { useResultToast } from "@/components/admin/feedback";
import { TagsField, TextField, Toggle } from "@/components/admin/fields";
import { ImageUpload } from "@/components/admin/image-upload";
import { mediaUrl } from "@/lib/env";
import type { Profile } from "@/lib/types";
import { initials } from "@/lib/utils";

export function ProfileForm({ initial }: { initial: Profile }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const showResult = useResultToast();
  const router = useRouter();
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await saveProfile({
        full_name: form.full_name,
        title: form.title,
        tagline: form.tagline,
        about: form.about,
        interests: form.interests,
        philosophy: form.philosophy,
        avatar_path: form.avatar_path,
        email: form.email,
        phone: form.phone,
        location: form.location,
        github_url: form.github_url,
        linkedin_url: form.linkedin_url,
        open_to_work: form.open_to_work,
      });
      setErrors(res.ok ? {} : res.fieldErrors ?? {});
      if (showResult(res)) router.refresh();
    });
  };

  const avatar = mediaUrl(form.avatar_path);

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-6 xl:col-span-2">
        <section className="panel space-y-5 p-6">
          <h2 className="font-display text-base font-semibold text-white">Identity</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Full name" value={form.full_name} onChange={(v) => set("full_name", v)} error={errors.full_name} required maxLength={120} />
            <TextField label="Title" value={form.title} onChange={(v) => set("title", v)} error={errors.title} required maxLength={120} />
            <TextField label="Tagline" value={form.tagline} onChange={(v) => set("tagline", v)} error={errors.tagline} className="sm:col-span-2" maxLength={200} help="Used in social previews and as the hero subtitle fallback." />
            <TextField label="About" value={form.about} onChange={(v) => set("about", v)} error={errors.about} multiline rows={6} className="sm:col-span-2" maxLength={4000} />
            <TagsField label="Technical interests" value={form.interests} onChange={(v) => set("interests", v)} error={errors.interests} className="sm:col-span-2" />
            <TextField label="Development philosophy" value={form.philosophy} onChange={(v) => set("philosophy", v)} error={errors.philosophy} multiline rows={3} className="sm:col-span-2" maxLength={2000} />
          </div>
          <Toggle label="Open to opportunities" description="Shows the green availability badge in the hero." checked={form.open_to_work} onChange={(v) => set("open_to_work", v)} />
        </section>

        <section className="panel space-y-5 p-6">
          <h2 className="font-display text-base font-semibold text-white">Contact & links</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Email" type="email" value={form.email} onChange={(v) => set("email", v)} error={errors.email} />
            <TextField label="Phone" type="tel" value={form.phone} onChange={(v) => set("phone", v)} error={errors.phone} placeholder="Optional — hidden when empty" />
            <TextField label="Location" value={form.location} onChange={(v) => set("location", v)} error={errors.location} />
            <TextField label="GitHub URL" type="url" value={form.github_url} onChange={(v) => set("github_url", v)} error={errors.github_url} placeholder="https://github.com/…" />
            <TextField label="LinkedIn URL" type="url" value={form.linkedin_url} onChange={(v) => set("linkedin_url", v)} error={errors.linkedin_url} placeholder="https://www.linkedin.com/in/…" className="sm:col-span-2" />
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className="panel p-6">
          <ImageUpload label="Profile photo" folder="avatar" value={form.avatar_path} onChange={(p) => set("avatar_path", p)} aspect="aspect-[4/5]" />
        </section>

        <section className="panel p-6" aria-label="Live preview">
          <p className="mb-4 font-mono text-[0.7rem] tracking-[0.2em] text-fg-subtle uppercase">Live preview</p>
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,var(--accent),var(--accent-2))]">
              {avatar ? (
                <Image src={avatar} alt="" fill sizes="64px" className="object-cover" />
              ) : (
                <span className="grid h-full place-items-center font-display font-semibold text-white">{initials(form.full_name)}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-semibold text-white">{form.full_name || "Your name"}</p>
              <p className="truncate text-sm text-accent-3">{form.title}</p>
              {form.location && (
                <p className="mt-1 flex items-center gap-1 text-xs text-fg-subtle">
                  <MapPin size={12} /> {form.location}
                </p>
              )}
            </div>
          </div>
          {form.tagline && <p className="mt-4 text-sm text-fg-muted">&ldquo;{form.tagline}&rdquo;</p>}
        </section>

        <div className="sticky bottom-4">
          <button type="submit" className="btn btn-primary w-full" disabled={pending}>
            {pending ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
            {pending ? "Saving…" : "Save profile"}
          </button>
        </div>
      </div>
    </form>
  );
}
