import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { EmptyState, PageHeader, Pagination, Table, Td, fmtDateTime } from "@/components/admin/ui";

export const metadata = { title: "Activity Logs" };
const PER = 50;

export default async function ActivityPage(props: PageProps<"/admin/activity">) {
  await requirePage("activity.view");
  const sp = await props.searchParams;
  const type = typeof sp.type === "string" ? sp.type.replace(/[^a-z_]/g, "") : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const db = await serverClient();
  let q = db.from("activity_logs").select("id, action, entity_type, entity_id, summary, diff, created_at, profiles(full_name, email)", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  if (type) q = q.eq("entity_type", type);
  const { data, count } = await q;
  const types = ["pages", "blogs", "offers", "redirects", "clients", "inquiries", "website_settings", "navigation_menus", "social_links", "users", "roles", "role_permissions", "media_assets", "profiles"];
  return (
    <>
      <PageHeader title="Activity Logs" description="An append-only audit trail of changes made in the admin panel." />
      <form className="mb-4 flex gap-2">
        <select name="type" defaultValue={type} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label="Filter by type">
          <option value="">All types</option>
          {types.map((t) => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
        </select>
        <button className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-white">Filter</button>
      </form>
      {(data ?? []).length === 0 ? <EmptyState title="No activity yet" /> : (
        <Table head={["When", "Who", "Action", "Item", "Changes"]}>
          {data!.map((a) => {
            const who = a.profiles as unknown as { full_name: string; email: string } | null;
            const changed = a.diff ? Object.keys(a.diff as object) : [];
            return (
              <tr key={a.id}>
                <Td className="whitespace-nowrap text-xs text-slate-500">{fmtDateTime(a.created_at)}</Td>
                <Td className="text-xs">{who?.full_name || who?.email || "System / public"}</Td>
                <Td className="text-xs capitalize">{a.action}</Td>
                <Td className="text-xs"><span className="text-slate-500">{a.entity_type.replace(/_/g, " ")}</span> {a.summary && <span className="text-slate-800">“{a.summary}”</span>}</Td>
                <Td className="max-w-xs truncate text-xs text-slate-500">{changed.join(", ") || "—"}</Td>
              </tr>
            );
          })}
        </Table>
      )}
      <Pagination page={page} totalPages={Math.ceil((count ?? 0) / PER)} hrefFor={(p) => `/admin/activity?${new URLSearchParams({ ...(type && { type }), page: String(p) })}`} />
    </>
  );
}
