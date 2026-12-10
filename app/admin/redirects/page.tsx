import Link from "next/link";
import { Plus } from "lucide-react";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { Badge, EmptyState, LinkButton, PageHeader, Pagination, Table, Td, fmtDateTime } from "@/components/admin/ui";

export const metadata = { title: "Redirects" };
const PER = 25;

export default async function RedirectsPage(props: PageProps<"/admin/redirects">) {
  await requirePage("redirects.manage");
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().replace(/[%,()]/g, "") : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const db = await serverClient();
  let query = db.from("redirects").select("*", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  if (q) query = query.or(`source_path.ilike.%${q}%,destination.ilike.%${q}%`);
  const { data, count } = await query;
  return (
    <>
      <PageHeader title="Redirect Management" description="301 (permanent) and 302 (temporary) redirects, handled server-side before the page renders. Loops are blocked automatically." actions={<LinkButton href="/admin/redirects/new"><Plus className="size-4" /> New redirect</LinkButton>} />
      <form className="mb-4"><input name="q" defaultValue={q} placeholder="Search old or new URL…" className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm" /></form>
      {(data ?? []).length === 0 ? <EmptyState title={q ? "No redirects match" : "No redirects yet"} /> : (
        <Table head={["From", "To", "Type", "Status", "Hits", "Last hit"]}>
          {data!.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50">
              <Td><Link href={`/admin/redirects/${r.id}`} className="font-mono text-xs text-slate-900 hover:text-primary-dark">{r.source_path}</Link></Td>
              <Td className="max-w-xs truncate font-mono text-xs text-slate-600">{r.destination}</Td>
              <Td><Badge color={r.status_code === 301 ? "teal" : "amber"}>{r.status_code}</Badge></Td>
              <Td>{r.is_enabled ? <Badge color="green">enabled</Badge> : <Badge>disabled</Badge>}</Td>
              <Td>{r.hit_count}</Td>
              <Td className="text-xs text-slate-500">{fmtDateTime(r.last_hit_at)}</Td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} totalPages={Math.ceil((count ?? 0) / PER)} hrefFor={(p) => `/admin/redirects?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`} />
    </>
  );
}
