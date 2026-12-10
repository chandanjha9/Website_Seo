"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";

export type LoginState = { error?: string };

const schema = z.object({
  email: z.string().trim().max(200).pipe(z.email()),
  password: z.string().min(1).max(200),
  mode: z.enum(["admin", "staff"]),
  next: z.string().max(300).optional(),
});

const GENERIC = "Invalid email or password.";

export async function signIn(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({
    email: form.get("email"),
    password: form.get("password"),
    mode: form.get("mode"),
    next: form.get("next") || undefined,
  });
  if (!parsed.success) return { error: GENERIC };
  const { email, password, mode, next } = parsed.data;

  const db = await serverClient();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: error?.status === 429 ? "Too many attempts. Please wait and try again." : GENERIC };

  const { data: profile } = await db
    .from("profiles")
    .select("is_active, roles(is_admin_role)")
    .eq("id", data.user.id)
    .maybeSingle();
  const role = profile?.roles as unknown as { is_admin_role: boolean } | null;

  if (!profile || !profile.is_active || !role) {
    await db.auth.signOut();
    return { error: "This account is inactive. Contact your administrator." };
  }
  if (mode === "admin" && !role.is_admin_role) {
    await db.auth.signOut();
    return { error: "This account doesn't have administrator access. Use the staff sign-in page." };
  }

  await db.from("profiles").update({ last_login_at: new Date().toISOString() }).eq("id", data.user.id);
  // Only allow internal redirect targets inside the admin area.
  redirect(next && /^\/admin(\/[\w\-/]*)?$/.test(next) ? next : "/admin");
}

export async function signOut() {
  const db = await serverClient();
  await db.auth.signOut();
  redirect("/staff-access");
}
