import { ProfileForm } from "@/components/admin/profile-form";
import { PageHeader } from "@/components/admin/sidebar";
import { getAdminState } from "@/lib/admin/auth";
import { seedContent } from "@/lib/seed-content";
import type { Profile } from "@/lib/types";

export default async function ProfilePage() {
  const admin = await getAdminState();
  if (admin.state !== "ok") return null;
  const { data } = await admin.supabase.from("profiles").select("*").eq("id", 1).maybeSingle();
  const profile: Profile = { ...seedContent.profile, ...(data ?? {}) };

  return (
    <>
      <PageHeader title="Profile" description="Your name, introduction, photo and contact details. Empty fields are hidden on the website." />
      <ProfileForm initial={profile} />
    </>
  );
}
