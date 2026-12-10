import Link from "next/link";
import { Download } from "lucide-react";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { INQUIRY_STATUSES } from "@/lib/inquiries/schema";
import { EmptyState, PageHeader, Pagination, StatusBadge, Table, Td, btn, fmtDateTime } from "@/components/admin/ui";
import { applyInquiryFilters, parseInquiryFilters } from "./filters";

export const metadata = { title: "Inquiries" };
const PER = 25;

export default async function InquiriesPage(props: PageProps<"/admin/inquiries">) {
  const staff = await requirePage("inquiries.view");
  const f = parseInquiryFilters(await props.searchParams);
  const db = await serverClient();
  const base = db.from("inquiries").select("id, number, name, email, phone, service, status, spam_reason, created_at, profiles!inquiries_assigned_to_fkey(full_name)", { count: "exact" });
  const { data, count, error } = await applyInquiryFilters(base, f).order("created_at", { ascending: false }).range((f.page - 1) * PER, f.page * PER - 1);
  const params = new URLSearchParams({ ...(f.q && { q: f.q }), ...(f.status && { status: f.status }), ...(f.from && { from: f.from }), ...(f.to && { to: f.to }) });
  return (
    <>
      <PageHeader
        title="Inquiry Management"
        description="Every form submission from the website. New inquiries also trigger a Telegram alert once Telegram is configured."
        actions={staff.permissions.has("inquiries.export") && <a href={`/admin/inquiries/export?${params}`} className={btn("secondary")}><Download className="size-4" /> Export CSV</a>}
      />
      <form className="mb-4 flex flex-wrap items-end gap-2">
        <input name="q" defaultValue={f.q} placeholder="Search name, email, phone, message…" className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <select name="status" defaultValue={f.status} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label="Status">
          <option value="">All statuses</option>
          {INQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <label className="text-xs text-slate-500">From<input type="date" name="from" defaultValue={f.from} className="ml-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm" /></label>
        <label className="text-xs text-slate-500">To<input type="date" name="to" defaultValue={f.to} className="ml-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm" /></label>
        <button className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-white">Filter</button>
        {params.toString() && <Link href="/admin/inquiries" className="px-2 py-2 text-sm text-slate-500 hover:underline">Clear</Link>}
      </form>
      {error && <p className="mb-3 text-sm text-red-600">{error.message}</p>}
      {(data ?? []).length === 0 ? <EmptyState title="No inquiries found" /> : (
        <Table head={["#", "Name", "Contact", "Service", "Assigned", "Status", "Received"]}>
          {data!.map((q) => (
            <tr key={q.id} className="hover:bg-slate-50">
              <Td className="font-mono text-xs">{q.number}</Td>
              <Td><Link href={`/admin/inquiries/${q.id}`} className="font-medium text-slate-900 hover:text-primary-dark">{q.name}</Link></Td>
              <Td className="text-xs">{q.email}<br />{q.phone}</Td>
              <Td className="text-xs">{q.service || "—"}</Td>
              <Td className="text-xs">{(q.profiles as unknown as { full_name: string } | null)?.full_name ?? "—"}</Td>
              <Td><StatusBadge status={q.status} />{q.spam_reason && <span className="ml-1 text-xs text-amber-700" title={q.spam_reason}>· spam?</span>}</Td>
              <Td className="text-xs text-slate-500">{fmtDateTime(q.created_at)}</Td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={f.page} totalPages={Math.ceil((count ?? 0) / PER)} hrefFor={(p) => `/admin/inquiries?${new URLSearchParams({ ...Object.fromEntries(params), page: String(p) })}`} />
    </>
  );
}
