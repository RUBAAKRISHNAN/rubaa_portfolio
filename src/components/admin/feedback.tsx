"use client";

import { AlertTriangle, CheckCircle2, X, XCircle } from "lucide-react";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// =============================================================================
// Toasts
// =============================================================================

type Toast = { id: number; tone: "success" | "error"; text: string };

interface FeedbackApi {
  toast: (tone: Toast["tone"], text: string) => void;
  confirm: (opts: { title: string; body?: string; confirmLabel?: string; destructive?: boolean }) => Promise<boolean>;
}

const FeedbackContext = createContext<FeedbackApi | null>(null);

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useFeedback must be used inside <FeedbackProvider>");
  return ctx;
}

/** Helper: show the right toast for an ActionResult and return whether it succeeded. */
export function useResultToast() {
  const { toast } = useFeedback();
  return useCallback(
    (result: { ok: boolean; message?: string; error?: string }, fallback = "Saved") => {
      if (result.ok) toast("success", result.message ?? fallback);
      else toast("error", result.error ?? "Something went wrong");
      return result.ok;
    },
    [toast],
  );
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; body?: string; confirmLabel?: string; destructive?: boolean } | null>(null);

  const toast = useCallback((tone: Toast["tone"], text: string) => {
    const id = ++counter.current;
    setToasts((t) => [...t.slice(-3), { id, tone, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "error" ? 7000 : 3500);
  }, []);

  const confirm = useCallback<FeedbackApi["confirm"]>((opts) => {
    setConfirmState(opts);
    requestAnimationFrame(() => dialogRef.current?.showModal());
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const settle = (value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    dialogRef.current?.close();
  };

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}

      <div className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2" role="region" aria-label="Notifications">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl backdrop-blur-xl",
              "animate-[toast-in_0.35s_cubic-bezier(0.16,1,0.3,1)]",
              t.tone === "success" ? "border-emerald-400/25 bg-[#07140f]/90 text-emerald-100" : "border-red-400/25 bg-[#170909]/90 text-red-100",
            )}
          >
            {t.tone === "success" ? <CheckCircle2 size={18} className="mt-px shrink-0 text-emerald-400" /> : <XCircle size={18} className="mt-px shrink-0 text-red-400" />}
            <p className="flex-1">{t.text}</p>
            <button type="button" onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))} className="text-white/50 hover:text-white" aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        className="m-auto w-[min(92vw,440px)] rounded-2xl border border-white/10 bg-[#120e0b] p-0 text-fg shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
        onClose={() => {
          resolver.current?.(false);
          resolver.current = null;
        }}
        aria-labelledby="confirm-title"
      >
        {confirmState && (
          <div className="p-6">
            <div className="flex gap-4">
              <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", confirmState.destructive ? "bg-red-500/15 text-red-400" : "bg-accent/15 text-accent")}>
                <AlertTriangle size={18} />
              </span>
              <div>
                <h2 id="confirm-title" className="font-display text-lg font-semibold tracking-tight text-white">
                  {confirmState.title}
                </h2>
                {confirmState.body && <p className="mt-2 text-sm leading-relaxed text-fg-muted">{confirmState.body}</p>}
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => settle(false)} autoFocus>
                Cancel
              </button>
              <button
                type="button"
                className={cn("btn btn-sm", confirmState.destructive ? "bg-red-500 text-white hover:bg-red-600" : "btn-primary")}
                onClick={() => settle(true)}
              >
                {confirmState.confirmLabel ?? "Confirm"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </FeedbackContext.Provider>
  );
}
