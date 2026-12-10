"use client";

import { useActionState } from "react";
import { Loader2, Lock } from "lucide-react";
import { signIn, type LoginState } from "@/app/actions/auth";

export function LoginForm({ mode, next }: { mode: "admin" | "staff"; next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="mode" value={mode} />
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="input" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending} className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-dark px-4 py-3 font-semibold text-white hover:bg-primary disabled:opacity-60">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />} Sign in
      </button>
    </form>
  );
}
