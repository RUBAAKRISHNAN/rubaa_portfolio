"use client";

import { Archive, Inbox, Mail, MailOpen, Reply, Search, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deleteMessage, setMessageStatus } from "@/app/admin/actions";
import { IconButton } from "@/components/admin/collection-manager";
import { useFeedback, useResultToast } from "@/components/admin/feedback";
import type { ContactMessage } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const EMAIL_BADGE: Record<ContactMessage["email_status"], { label: string; cls: string }> = {
  sent: { label: "Emailed", cls: "text-emerald-300 border-emerald-400/25" },
  failed: { label: "Email failed", cls: "text-red-300 border-red-400/25" },
  not_configured: { label: "Not emailed", cls: "text-amber-200 border-amber-400/25" },
  pending: { label: "Pending", cls: "text-fg-muted" },
};

export function MessagesInbox({ messages }: { messages: ContactMessage[] }) {
  const router = useRouter();
  const { confirm } = useFeedback();
  const showResult = useResultToast();
  const [, start] = useTransition();
  const [tab, setTab] = useState<"inbox" | "new" | "archived">("inbox");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => {
      if (tab === "inbox" && m.status === "archived") return false;
      if (tab === "new" && m.status !== "new") return false;
      if (tab === "archived" && m.status !== "archived") return false;
      return !q || [m.name, m.email, m.subject, m.message].some((s) => s.toLowerCase().includes(q));
    });
  }, [messages, tab, query]);

  const current = messages.find((m) => m.id === openId) ?? null;

  const update = (id: string, status: ContactMessage["status"], quiet = true) =>
    start(async () => {
      const res = await setMessageStatus(id, status);
      if (!quiet || !res.ok) showResult(res, status === "archived" ? "Archived" : "Updated");
      router.refresh();
    });

  const openMessage = (m: ContactMessage) => {
    setOpenId(m.id);
    if (m.status === "new") update(m.id, "read");
  };

  const counts = {
    inbox: messages.filter((m) => m.status !== "archived").length,
    new: messages.filter((m) => m.status === "new").length,
    archived: messages.filter((m) => m.status === "archived").length,
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-2">
        <div className="mb-3 flex gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1" role="tablist" aria-label="Message folders">
          {(["inbox", "new", "archived"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn("flex-1 rounded-lg px-3 py-2 text-xs font-medium capitalize transition-colors", tab === t ? "bg-white/[0.08] text-white" : "text-fg-muted hover:text-white")}
            >
              {t === "new" ? "Unread" : t} <span className="ml-1 text-fg-subtle">{counts[t]}</span>
            </button>
          ))}
        </div>
        <div className="relative mb-3">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fg-subtle" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search messages…" className="input pl-10" aria-label="Search messages" />
        </div>
        <div className="panel overflow-hidden">
          {list.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-14 text-sm text-fg-subtle">
              <Inbox size={24} /> No messages here.
            </div>
          ) : (
            <ul className="max-h-[65vh] divide-y divide-white/[0.06] overflow-y-auto">
              {list.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => openMessage(m)}
                    className={cn("flex w-full gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.03]", openId === m.id && "bg-white/[0.05]")}
                  >
                    <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", m.status === "new" ? "bg-accent" : "bg-transparent")} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate text-sm", m.status === "new" ? "font-semibold text-white" : "text-fg")}>{m.name}</span>
                        <span className="shrink-0 text-[0.7rem] text-fg-subtle">{formatDate(m.created_at)}</span>
                      </span>
                      <span className="block truncate text-sm text-fg-muted">{m.subject}</span>
                      <span className="block truncate text-xs text-fg-subtle">{m.message}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <section className="panel min-h-[50vh] p-6 lg:col-span-3" aria-label="Message">
        {!current ? (
          <div className="grid h-full place-items-center text-sm text-fg-subtle">Select a message to read it.</div>
        ) : (
          <article>
            <header className="flex flex-col gap-4 border-b border-white/[0.06] pb-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold tracking-tight text-white">{current.subject}</h2>
                <p className="mt-2 text-sm text-fg-muted">
                  <span className="text-white">{current.name}</span> &lt;{current.email}&gt;
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-fg-subtle">
                  {formatDate(current.created_at, true)}
                  <span className={cn("chip text-[0.65rem]", EMAIL_BADGE[current.email_status].cls)}>{EMAIL_BADGE[current.email_status].label}</span>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <a
                  href={`mailto:${current.email}?subject=${encodeURIComponent(`Re: ${current.subject}`)}`}
                  className="btn btn-primary btn-sm"
                >
                  <Reply size={15} /> Reply
                </a>
                {current.status === "archived" ? (
                  <IconButton label="Move to inbox" onClick={() => update(current.id, "read", false)}>
                    <Inbox size={15} />
                  </IconButton>
                ) : (
                  <IconButton label="Archive" onClick={() => update(current.id, "archived", false)}>
                    <Archive size={15} />
                  </IconButton>
                )}
                <IconButton label={current.status === "new" ? "Mark as read" : "Mark as unread"} onClick={() => update(current.id, current.status === "new" ? "read" : "new")}>
                  {current.status === "new" ? <MailOpen size={15} /> : <Mail size={15} />}
                </IconButton>
                <IconButton
                  label="Delete"
                  danger
                  onClick={async () => {
                    if (await confirm({ title: "Delete message?", body: "This cannot be undone.", confirmLabel: "Delete", destructive: true })) {
                      start(async () => {
                        showResult(await deleteMessage(current.id));
                        setOpenId(null);
                        router.refresh();
                      });
                    }
                  }}
                >
                  <Trash2 size={15} />
                </IconButton>
              </div>
            </header>
            <p className="mt-5 text-[0.95rem] leading-relaxed whitespace-pre-wrap text-white/90">{current.message}</p>
          </article>
        )}
      </section>
    </div>
  );
}
