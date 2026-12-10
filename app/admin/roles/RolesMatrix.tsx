"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Badge, Card, btn } from "@/components/admin/ui";
import { useToast } from "@/components/admin/Toast";
import { createRole, deleteRole, setRolePermissions } from "./actions";

interface Role { id: string; name: string; label: string; description: string | null; is_admin_role: boolean; is_system: boolean }
interface Perm { id: string; key: string; module: string; description: string | null }

export function RolesMatrix({ roles, perms, links, iAmSuper }: { roles: Role[]; perms: Perm[]; links: { role_id: string; permission_id: string }[]; iAmSuper: boolean }) {
  const [selected, setSelected] = useState(roles.find((r) => r.name !== "super_admin")?.id ?? roles[0]?.id);
  const initial = useMemo(() => new Map(roles.map((r) => [r.id, new Set(links.filter((l) => l.role_id === r.id).map((l) => l.permission_id))])), [roles, links]);
  const [sets, setSets] = useState(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const role = roles.find((r) => r.id === selected);
  const locked = !role || role.name === "super_admin" || (role.name === "admin" && !iAmSuper);
  const modules = [...new Set(perms.map((p) => p.module))];
  const current = sets.get(selected!) ?? new Set<string>();
  const toggle = (pid: string) => setSets((m) => { const n = new Map(m); const s = new Set(n.get(selected!)); if (s.has(pid)) s.delete(pid); else s.add(pid); n.set(selected!, s); return n; });

  return (
    <div className="grid gap-6 xl:grid-cols-[280px_1fr]">
      <div className="space-y-4">
        <Card title="Roles">
          <ul className="space-y-1">
            {roles.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setSelected(r.id)} className={`w-full rounded-lg px-3 py-2 text-left text-sm ${selected === r.id ? "bg-primary-soft font-medium text-primary-dark" : "hover:bg-slate-50"}`}>
                  {r.label} {r.is_admin_role && <Badge color="teal">admin login</Badge>}
                  <span className="block text-xs text-slate-400">{r.name === "super_admin" ? "all permissions" : `${sets.get(r.id)?.size ?? 0} permissions`}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="New role">
          <form action={(f) => start(async () => {
            const r = await createRole({ label: f.get("label"), description: f.get("description"), is_admin_role: f.get("is_admin_role") === "on" });
            toast(r.ok ? r.message ?? "Created" : r.error, r.ok ? "success" : "error");
            if (r.ok) router.refresh();
          })} className="space-y-2">
            <input name="label" required placeholder="e.g. Blog Writer" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label="Role name" />
            <input name="description" placeholder="Description" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label="Description" />
            {iAmSuper && <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" name="is_admin_role" /> Can use the administrator login</label>}
            <button type="submit" disabled={pending} className={btn("secondary", "sm")}><Plus className="size-3.5" /> Create role</button>
          </form>
        </Card>
      </div>

      {role && (
        <Card
          title={`${role.label} — permissions`}
          actions={
            <div className="flex gap-2">
              {!role.is_system && (
                <button type="button" disabled={pending} className={btn("ghost", "sm") + " text-red-600"} onClick={() => confirm(`Delete role ${role.label}?`) && start(async () => {
                  const r = await deleteRole(role.id);
                  toast(r.ok ? r.message ?? "Deleted" : r.error, r.ok ? "success" : "error");
                  if (r.ok) router.refresh();
                })}><Trash2 className="size-3.5" /> Delete role</button>
              )}
              {!locked && (
                <button type="button" disabled={pending} className={btn("primary", "sm")} onClick={() => start(async () => {
                  const r = await setRolePermissions(role.id, [...current]);
                  toast(r.ok ? r.message ?? "Saved" : r.error, r.ok ? "success" : "error");
                  if (r.ok) router.refresh();
                })}>{pending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save permissions</button>
              )}
            </div>
          }
        >
          {role.description && <p className="mb-4 text-sm text-slate-500">{role.description}</p>}
          {locked && <p className="mb-4 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">{role.name === "super_admin" ? "Super Admin always has every permission." : "Only a Super Admin can change this role."}</p>}
          <div className="grid gap-4 md:grid-cols-2">
            {modules.map((m) => (
              <fieldset key={m} disabled={locked} className="rounded-lg border border-slate-200 p-3">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{m.replace(/_/g, " ")}</legend>
                {perms.filter((p) => p.module === m).map((p) => (
                  <label key={p.id} className="flex items-start gap-2 py-1 text-sm">
                    <input type="checkbox" className="mt-1 size-4 accent-[var(--color-primary)]" checked={role.name === "super_admin" || current.has(p.id)} onChange={() => toggle(p.id)} />
                    <span><span className="font-mono text-xs text-slate-700">{p.key}</span><span className="block text-xs text-slate-500">{p.description}</span></span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
