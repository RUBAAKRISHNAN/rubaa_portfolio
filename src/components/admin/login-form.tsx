"use client";

import { Loader2, LogIn } from "lucide-react";
import { useActionState } from "react";
import { signIn } from "@/app/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, null);
  const errors = state && !state.ok ? state.fieldErrors ?? {} : {};

  return (
    <form action={action} className="space-y-4" noValidate>
      <div>
        <label htmlFor="email" className="field-label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className="input" aria-invalid={errors.email ? true : undefined} />
        {errors.email && <p className="field-error">{errors.email}</p>}
      </div>
      <div>
        <label htmlFor="password" className="field-label">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" aria-invalid={errors.password ? true : undefined} />
        {errors.password && <p className="field-error">{errors.password}</p>}
      </div>
      {state && !state.ok && !state.fieldErrors && (
        <p role="alert" className="rounded-lg border border-red-400/25 bg-red-400/[0.07] px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      )}
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? <Loader2 size={17} className="animate-spin" /> : <LogIn size={17} />}
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
