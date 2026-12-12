import { SettingsForm } from "@/components/admin/settings-form";
import { PageHeader } from "@/components/admin/sidebar";
import { getAdminState } from "@/lib/admin/auth";
import { seedContent } from "@/lib/seed-content";
import type { SiteSettings } from "@/lib/types";

export default async function SettingsPage() {
  const admin = await getAdminState();
  if (admin.state !== "ok") return null;
  const { data } = await admin.supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
  const settings: SiteSettings = { ...seedContent.settings, ...(data ?? {}) };
  // Strip DB-only columns before handing to the form.
  const clean = Object.fromEntries(Object.keys(seedContent.settings).map((k) => [k, settings[k as keyof SiteSettings]])) as unknown as SiteSettings;

  return (
    <>
      <PageHeader title="Website settings" description="Titles, SEO, colours, animation and section visibility." />
      <SettingsForm initial={clean} />
    </>
  );
}
