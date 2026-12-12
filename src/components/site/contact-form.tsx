"use client";

import { AlertCircle, CheckCircle2, Info, Loader2, Send } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent" }
  | { kind: "stored"; message: string }
  | { kind: "error"; message: string };

type Fields = "name" | "email" | "subject" | "message";
const LIMITS: Record<Fields, number> = { name: 100, email: 200, subject: 150, message: 5000 };

function validate(data: Record<Fields, string>): Partial<Record<Fields, string>> {
  const errors: Partial<Record<Fields, string>> = {};
  if (!data.name.trim()) errors.name = "Please enter your name.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email.trim())) errors.email = "Please enter a valid email address.";
  if (!data.subject.trim()) errors.subject = "Please add a subject.";
  if (data.message.trim().length < 10) errors.message = "Message should be at least 10 characters.";
  for (const key of Object.keys(LIMITS) as Fields[]) {
    if (data[key].length > LIMITS[key]) errors[key] = `Must be ${LIMITS[key]} characters or fewer.`;
  }
  return errors;
}

export function ContactForm({ fallbackEmail }: { fallbackEmail: string }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [startedAt] = useState(() => Date.now());
  const formRef = useRef<HTMLFormElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status.kind === "sending") return;
    const fd = new FormData(e.currentTarget);
    const data = {
      name: String(fd.get("name") ?? ""),
      email: String(fd.get("email") ?? ""),
      subject: String(fd.get("subject") ?? ""),
      message: String(fd.get("message") ?? ""),
    };
    const clientErrors = validate(data);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      const first = Object.keys(clientErrors)[0];
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, website: String(fd.get("website") ?? ""), startedAt }),
      });
      const json = (await res.json().catch(() => ({}))) as { status?: string; error?: string; fieldErrors?: Partial<Record<Fields, string>> };
      if (res.ok && json.status === "sent") {
        setStatus({ kind: "sent" });
        formRef.current?.reset();
        return;
      }
      if (res.ok && json.status === "stored") {
        setStatus({
          kind: "stored",
          message: `Your message was saved, but the email notification couldn't be delivered right now, so a reply may take a little longer.${
            fallbackEmail ? ` You can also reach me directly at ${fallbackEmail}.` : ""
          }`,
        });
        formRef.current?.reset();
        return;
      }
      if (json.fieldErrors) setErrors(json.fieldErrors);
      setStatus({ kind: "error", message: json.error ?? "Something went wrong. Please try again." });
    } catch {
      setStatus({ kind: "error", message: "Network error — please check your connection and try again." });
    }
  }

  const field = (name: Fields) => ({
    id: `contact-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `contact-${name}-error` : undefined,
    maxLength: LIMITS[name],
    className: "input",
    onChange: () => errors[name] && setErrors((prev) => ({ ...prev, [name]: undefined })),
  });

  const errorText = (name: Fields) =>
    errors[name] ? (
      <p id={`contact-${name}-error`} className="field-error">
        {errors[name]}
      </p>
    ) : null;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-5" aria-describedby="contact-status">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="field-label">
            Name
          </label>
          <input {...field("name")} type="text" autoComplete="name" placeholder="Your name" required />
          {errorText("name")}
        </div>
        <div>
          <label htmlFor="contact-email" className="field-label">
            Email
          </label>
          <input {...field("email")} type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" required />
          {errorText("email")}
        </div>
      </div>
      <div>
        <label htmlFor="contact-subject" className="field-label">
          Subject
        </label>
        <input {...field("subject")} type="text" placeholder="What would you like to discuss?" required />
        {errorText("subject")}
      </div>
      <div>
        <label htmlFor="contact-message" className="field-label">
          Message
        </label>
        <textarea {...field("message")} rows={6} placeholder="Tell me about your project, role or idea…" required />
        {errorText("message")}
      </div>

      {/* Honeypot: hidden from people and assistive tech, attractive to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={status.kind === "sending"}>
          {status.kind === "sending" ? (
            <>
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
              Sending…
            </>
          ) : (
            <>
              Send message
              <Send size={16} aria-hidden="true" />
            </>
          )}
        </button>
        <p className="text-xs text-fg-subtle">Your details are only used to reply to you.</p>
      </div>

      <div id="contact-status" role="status" aria-live="polite">
        {status.kind === "sent" && (
          <Notice tone="success" icon={CheckCircle2}>
            Thanks — your message has been delivered. I&apos;ll get back to you soon.
          </Notice>
        )}
        {status.kind === "stored" && (
          <Notice tone="info" icon={Info}>
            {status.message}
          </Notice>
        )}
        {status.kind === "error" && (
          <Notice tone="error" icon={AlertCircle}>
            {status.message}
          </Notice>
        )}
      </div>
    </form>
  );
}

function Notice({ tone, icon: Icon, children }: { tone: "success" | "info" | "error"; icon: typeof Info; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        tone === "success" && "border-emerald-400/25 bg-emerald-400/[0.07] text-emerald-200",
        tone === "info" && "border-sky-400/25 bg-sky-400/[0.07] text-sky-100",
        tone === "error" && "border-red-400/25 bg-red-400/[0.07] text-red-200",
      )}
    >
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
