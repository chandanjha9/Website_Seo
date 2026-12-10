"use client";

import { useActionState } from "react";
import { btn } from "@/components/admin/ui";
import { changePassword } from "./actions";
import type { ActionResult } from "@/lib/admin/action";

export function PasswordForm() {
  const [state, action, pending] = useActionState<ActionResult, FormData>(changePassword, { ok: true });
  const cls = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
  return (
    <form action={action} className="space-y-3">
      <div><label htmlFor="current" className="mb-1 block text-xs font-medium text-slate-600">Current password</label><input id="current" name="current" type="password" autoComplete="current-password" required className={cls} /></div>
      <div><label htmlFor="next" className="mb-1 block text-xs font-medium text-slate-600">New password (10+ characters, letters and a number)</label><input id="next" name="next" type="password" autoComplete="new-password" required className={cls} /></div>
      <div><label htmlFor="confirm" className="mb-1 block text-xs font-medium text-slate-600">Confirm new password</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" required className={cls} /></div>
      {state.ok && state.message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.message}</p>}
      {!state.ok && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending} className={btn()}>Change password</button>
    </form>
  );
}
