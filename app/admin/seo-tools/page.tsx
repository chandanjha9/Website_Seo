import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { Badge, PageHeader, Table, Td } from "@/components/admin/ui";
import { ToolToggle } from "./ToolToggle";

export const metadata = { title: "SEO Tools" };

export default async function SeoToolsAdmin() {
  await requirePage("seo_tools.manage");
  const db = await serverClient();
  const { data } = await db.from("seo_tools").select("key, name, slug, category, availability, provider, is_enabled, daily_limit").order("sort_order");
  const avail = { ready: <Badge color="green">working</Badge>, server: <Badge color="green">working (server)</Badge>, requires_api: <Badge color="blue">needs API key</Badge> } as const;
  return (
    <>
      <PageHeader title="SEO Tools Management" description="Show or hide tools on the public website. Tools that need a paid data provider stay in “coming soon” mode until a provider key is configured. Daily limits are per visitor IP." />
      <Table head={["Tool", "Category", "Engine", "Provider", "Visible"]}>
        {(data ?? []).map((t) => (
          <tr key={t.key}>
            <Td><a href={`/tools/${t.slug}`} target="_blank" rel="noopener" className="font-medium text-slate-900 hover:text-primary-dark">{t.name}</a></Td>
            <Td className="text-xs">{t.category}</Td>
            <Td>{avail[t.availability as keyof typeof avail]}</Td>
            <Td className="text-xs text-slate-500">{t.provider ?? "In-house"}</Td>
            <Td><ToolToggle toolKey={t.key} enabled={t.is_enabled} /></Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
