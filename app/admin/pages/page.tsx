import Link from "next/link";
import { Plus } from "lucide-react";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { Badge, LinkButton, PageHeader, StatusBadge, Table, Td, fmtDateTime } from "@/components/admin/ui";
import { PageRowActions } from "./PageRowActions";

export const metadata = { title: "Pages" };

export default async function PagesList(props: PageProps<"/admin/pages">) {
  const staff = await requirePage("pages.view");
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const db = await serverClient();
  let query = db.from("pages").select("id, title, slug, template, status, is_enabled, draft_updated_at, updated_at, published_at").order("sort_order").order("slug");
  if (q) query = query.or(`title.ilike.%${q.replace(/[%,()]/g, "")}%,slug.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const { data: pages, error } = await query;

  return (
    <>
      <PageHeader
        title="Pages & Content"
        description="Create, edit, enable/disable and publish website pages. Edit sections inside each page."
        actions={staff.permissions.has("pages.edit") && <LinkButton href="/admin/pages/new"><Plus className="size-4" /> New page</LinkButton>}
      />
      <form className="mb-4">
        <input name="q" defaultValue={q} placeholder="Search by title or URL…" className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </form>
      {error && <p className="text-red-600">{error.message}</p>}
      <Table head={["Page", "URL", "Status", "Visibility", "Last change", ""]}>
        {(pages ?? []).map((p) => (
          <tr key={p.id} className="hover:bg-slate-50">
            <Td>
              <Link href={`/admin/pages/${p.id}`} className="font-medium text-slate-900 hover:text-primary-dark">{p.title}</Link>
              <span className="ml-2 text-xs text-slate-400">{p.template}</span>
            </Td>
            <Td><code className="text-xs text-slate-600">/{p.slug}</code></Td>
            <Td>
              <div className="flex flex-wrap gap-1">
                <StatusBadge status={p.status} />
                {p.draft_updated_at && <Badge color="amber">unpublished changes</Badge>}
              </div>
            </Td>
            <Td>{p.is_enabled ? <Badge color="green">enabled</Badge> : <Badge color="red">disabled</Badge>}</Td>
            <Td className="text-xs text-slate-500">{fmtDateTime(p.draft_updated_at ?? p.updated_at)}</Td>
            <Td className="text-right">
              <PageRowActions
                id={p.id}
                slug={p.slug}
                enabled={p.is_enabled}
                live={p.status === "published"}
                canPublish={staff.permissions.has("pages.publish")}
                canDelete={staff.permissions.has("pages.delete") && p.slug !== ""}
              />
            </Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
