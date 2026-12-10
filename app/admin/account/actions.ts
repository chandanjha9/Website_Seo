"use server";

import { serverClient } from "@/lib/supabase/server";
import { getStaff } from "@/lib/auth/dal";
import type { ActionResult } from "@/lib/admin/action";

export async function changePassword(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: "Please sign in again." };
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (next.length < 10) return { ok: false, error: "New password must be at least 10 characters." };
  if (!/[a-z]/i.test(next) || !/\d/.test(next)) return { ok: false, error: "Use letters and at least one number." };
  if (next !== confirm) return { ok: false, error: "The new passwords don't match." };
  const db = await serverClient();
  // Re-verify the current password before changing it.
  const { error: authErr } = await db.auth.signInWithPassword({ email: staff.email, password: current });
  if (authErr) return { ok: false, error: "Current password is incorrect." };
  const { error } = await db.auth.updateUser({ password: next });
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: "Password changed." };
}
