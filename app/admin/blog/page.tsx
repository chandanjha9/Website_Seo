import Link from "next/link";
import { Plus } from "lucide-react";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { Badge, EmptyState, LinkButton, PageHeader, Pagination, StatusBadge, Table, Td, btn, fmtDateTime } from "@/components/admin/ui";

export const metadata = { title: "Blog" };
const PER = 20;

export default async function BlogAdmin(props: PageProps<"/admin/blog">) {
  const staff = await requirePage("blog.view");
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().replace(/[%,()]/g, "") : "";
  const status = typeof sp.status === "string" && ["draft", "scheduled", "published"].includes(sp.status) ? sp.status : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const db = await serverClient();
  let query = db.from("blogs").select("id, title, slug, status, published_at, is_featured, updated_at, blog_categories(name)", { count: "exact" }).order("updated_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  if (q) query = query.ilike("title", `%${q}%`);
  if (status) query = query.eq("status", status);
  const { data, count } = await query;
  return (
    <>
      <PageHeader
        title="Blog Management"
        description="Published posts appear on /blog automatically. Scheduled posts go live at their publish time."
        actions={<>
          <Link href="/admin/blog/categories" className={btn("secondary")}>Categories</Link>
          {staff.permissions.has("blog.edit") && <LinkButton href="/admin/blog/new"><Plus className="size-4" /> New post</LinkButton>}
        </>}
      />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search titles…" className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <select name="status" defaultValue={status} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label="Status">
          <option value="">All</option><option value="draft">Draft</option><option value="scheduled">Scheduled</option><option value="published">Published</option>
        </select>
        <button className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-white">Filter</button>
      </form>
      {(data ?? []).length === 0 ? <EmptyState title="No posts found" /> : (
        <Table head={["Title", "Category", "Status", "Publish date", "Updated"]}>
          {data!.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <Td>
                <Link href={`/admin/blog/${p.id}`} className="font-medium text-slate-900 hover:text-primary-dark">{p.title}</Link>
                {p.is_featured && <span className="ml-2"><Badge color="amber">featured</Badge></span>}
              </Td>
              <Td className="text-xs">{(p.blog_categories as unknown as { name: string } | null)?.name ?? "—"}</Td>
              <Td><StatusBadge status={p.status} /></Td>
              <Td className="text-xs text-slate-500">{fmtDateTime(p.published_at)}</Td>
              <Td className="text-xs text-slate-500">{fmtDateTime(p.updated_at)}</Td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} totalPages={Math.ceil((count ?? 0) / PER)} hrefFor={(n) => `/admin/blog?${new URLSearchParams({ ...(q && { q }), ...(status && { status }), page: String(n) })}`} />
    </>
  );
}
