import Link from "next/link";
import { Plus } from "lucide-react";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { EmptyState, LinkButton, PageHeader, Pagination, StatusBadge, Table, Td, fmtDateTime } from "@/components/admin/ui";

export const metadata = { title: "Clients" };
const PER = 20;
const STATUSES = ["lead", "active", "paused", "completed", "churned"];

export default async function ClientsPage(props: PageProps<"/admin/clients">) {
  const staff = await requirePage("clients.view");
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().replace(/[%,()]/g, "") : "";
  const status = typeof sp.status === "string" && STATUSES.includes(sp.status) ? sp.status : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const db = await serverClient();
  let query = db.from("clients").select("id, name, company, email, phone, status, services, created_at", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  if (q) query = query.or(`name.ilike.%${q}%,company.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);
  if (status) query = query.eq("status", status);
  const { data, count } = await query;
  const qs = (p: number) => `/admin/clients?${new URLSearchParams({ ...(q && { q }), ...(status && { status }), page: String(p) })}`;
  return (
    <>
      <PageHeader title="Client Management" description="Private client records — never visible on the public website." actions={staff.permissions.has("clients.edit") && <LinkButton href="/admin/clients/new"><Plus className="size-4" /> Add client</LinkButton>} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search name, company, email, phone…" className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <select name="status" defaultValue={status} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-white">Filter</button>
      </form>
      {(data ?? []).length === 0 ? <EmptyState title="No clients found" /> : (
        <Table head={["Client", "Contact", "Services", "Status", "Added"]}>
          {data!.map((c) => (
            <tr key={c.id} className="hover:bg-slate-50">
              <Td><Link href={`/admin/clients/${c.id}`} className="font-medium text-slate-900 hover:text-primary-dark">{c.name}</Link>{c.company && <p className="text-xs text-slate-500">{c.company}</p>}</Td>
              <Td className="text-xs">{c.email}<br />{c.phone}</Td>
              <Td className="text-xs">{(c.services ?? []).join(", ") || "—"}</Td>
              <Td><StatusBadge status={c.status} /></Td>
              <Td className="text-xs text-slate-500">{fmtDateTime(c.created_at)}</Td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} totalPages={Math.ceil((count ?? 0) / PER)} hrefFor={qs} />
    </>
  );
}
