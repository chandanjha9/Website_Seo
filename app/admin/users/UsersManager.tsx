"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, KeyRound, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { Badge, Card, Table, Td, btn, fmtDateTime } from "@/components/admin/ui";
import { useToast } from "@/components/admin/Toast";
import { createUser, deleteUser, resetPassword, updateUser } from "./actions";

interface U { id: string; full_name: string; email: string; phone: string | null; is_active: boolean; last_login_at: string | null; created_at: string; role_id: string | null }
interface R { id: string; name: string; label: string }

const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";

export function UsersManager({ users, roles, meId, iAmSuper }: { users: U[]; roles: R[]; meId: string; iAmSuper: boolean }) {
  const [mode, setMode] = useState<{ kind: "create" } | { kind: "edit"; user: U } | null>(null);
  const [secret, setSecret] = useState<{ email: string; password: string } | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const roleLabel = (id: string | null) => roles.find((r) => r.id === id)?.label ?? "—";
  const assignable = roles.filter((r) => iAmSuper || r.name !== "super_admin");

  const submit = (form: FormData) =>
    start(async () => {
      const v = Object.fromEntries(form) as Record<string, unknown>;
      if (mode?.kind === "edit") {
        const r = await updateUser(mode.user.id, { ...v, is_active: form.get("is_active") === "on" });
        toast(r.ok ? r.message ?? "Saved" : r.error, r.ok ? "success" : "error");
        if (r.ok) { setMode(null); router.refresh(); }
      } else {
        const r = await createUser(v);
        if (r.ok && r.data?.password) { setSecret({ email: String(v.email), password: r.data.password }); setMode(null); router.refresh(); }
        else if (!r.ok) toast(r.error, "error");
      }
    });

  return (
    <div className="space-y-6">
      {secret && (
        <Card title="Temporary password — shown only once" actions={<button type="button" onClick={() => setSecret(null)} aria-label="Close"><X className="size-4" /></button>}>
          <p className="text-sm text-slate-600">Give these sign-in details to <strong>{secret.email}</strong> through a secure channel. They should change the password after signing in.</p>
          <div className="mt-3 flex items-center gap-2">
            <code className="rounded-lg bg-slate-900 px-3 py-2 font-mono text-sm text-emerald-300">{secret.password}</code>
            <button type="button" className={btn("secondary", "sm")} onClick={() => { navigator.clipboard.writeText(secret.password); toast("Copied", "success"); }}><Copy className="size-3.5" /> Copy</button>
          </div>
        </Card>
      )}

      {mode ? (
        <Card title={mode.kind === "edit" ? `Edit ${mode.user.email}` : "Create user"}>
          <form action={submit} className="grid gap-4 md:grid-cols-2">
            {mode.kind === "create" && (
              <div><label htmlFor="email" className="mb-1 block text-xs font-medium text-slate-600">Email *</label><input id="email" name="email" type="email" required className={input} /></div>
            )}
            <div><label htmlFor="full_name" className="mb-1 block text-xs font-medium text-slate-600">Full name *</label><input id="full_name" name="full_name" required defaultValue={mode.kind === "edit" ? mode.user.full_name : ""} className={input} /></div>
            <div><label htmlFor="phone" className="mb-1 block text-xs font-medium text-slate-600">Phone</label><input id="phone" name="phone" defaultValue={mode.kind === "edit" ? mode.user.phone ?? "" : ""} className={input} /></div>
            <div>
              <label htmlFor="role_id" className="mb-1 block text-xs font-medium text-slate-600">Role *</label>
              <select id="role_id" name="role_id" required defaultValue={mode.kind === "edit" ? mode.user.role_id ?? "" : ""} className={input}>
                <option value="" disabled>Choose a role</option>
                {assignable.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </div>
            {mode.kind === "edit" && (
              <label className="flex items-center gap-2 pt-5 text-sm"><input type="checkbox" name="is_active" defaultChecked={mode.user.is_active} className="size-4" /> Account active</label>
            )}
            <div className="flex gap-2 md:col-span-2">
              <button type="submit" disabled={pending} className={btn()}>{pending && <Loader2 className="size-4 animate-spin" />} {mode.kind === "edit" ? "Save changes" : "Create user"}</button>
              <button type="button" className={btn("ghost")} onClick={() => setMode(null)}>Cancel</button>
            </div>
          </form>
        </Card>
      ) : (
        <button type="button" className={btn()} onClick={() => setMode({ kind: "create" })}><Plus className="size-4" /> Create user</button>
      )}

      <Table head={["User", "Role", "Status", "Last sign-in", ""]}>
        {users.map((u) => (
          <tr key={u.id} className="hover:bg-slate-50">
            <Td><p className="font-medium text-slate-900">{u.full_name || "—"} {u.id === meId && <Badge color="teal">you</Badge>}</p><p className="text-xs text-slate-500">{u.email}</p></Td>
            <Td>{roleLabel(u.role_id)}</Td>
            <Td>{u.is_active ? <Badge color="green">active</Badge> : <Badge color="red">deactivated</Badge>}</Td>
            <Td className="text-xs text-slate-500">{fmtDateTime(u.last_login_at)}</Td>
            <Td className="text-right">
              <div className="flex justify-end gap-1">
                <button type="button" className={btn("secondary", "sm")} onClick={() => setMode({ kind: "edit", user: u })}><Pencil className="size-3.5" /> Edit</button>
                <button type="button" disabled={pending} className={btn("ghost", "sm")} title="Reset password" onClick={() => confirm(`Generate a new temporary password for ${u.email}?`) && start(async () => {
                  const r = await resetPassword(u.id);
                  if (r.ok && r.data?.password) setSecret({ email: u.email, password: r.data.password }); else if (!r.ok) toast(r.error, "error");
                })}><KeyRound className="size-3.5" /></button>
                {u.id !== meId && (
                  <button type="button" disabled={pending} className={btn("ghost", "sm")} aria-label="Delete user" onClick={() => confirm(`Delete ${u.email} permanently?`) && start(async () => {
                    const r = await deleteUser(u.id);
                    toast(r.ok ? r.message ?? "Deleted" : r.error, r.ok ? "success" : "error");
                    router.refresh();
                  })}><Trash2 className="size-3.5 text-red-500" /></button>
                )}
              </div>
            </Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
