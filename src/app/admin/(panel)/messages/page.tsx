import { MessagesInbox } from "@/components/admin/messages-inbox";
import { PageHeader } from "@/components/admin/sidebar";
import { getAdminState } from "@/lib/admin/auth";
import type { ContactMessage } from "@/lib/types";

export default async function MessagesPage() {
  const admin = await getAdminState();
  if (admin.state !== "ok") return null;
  const { data } = await admin.supabase
    .from("contact_messages")
    .select("id, name, email, subject, message, status, email_status, created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  return (
    <>
      <PageHeader title="Contact messages" description="Everything sent through the contact form. Reply opens your email client." />
      <MessagesInbox messages={(data ?? []) as ContactMessage[]} />
    </>
  );
}
