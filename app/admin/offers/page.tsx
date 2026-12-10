import Link from "next/link";
import { Plus } from "lucide-react";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { Badge, EmptyState, LinkButton, PageHeader, Table, Td, fmtDateTime } from "@/components/admin/ui";
import { nowMs } from "@/lib/admin/time";

export const metadata = { title: "Offers" };

export default async function OffersPage() {
  await requirePage("offers.manage");
  const db = await serverClient();
  const { data } = await db.from("offers").select("*").order("priority", { ascending: false }).order("starts_at", { ascending: false });
  const now = nowMs();
  const state = (o: { is_active: boolean; starts_at: string; ends_at: string }) =>
    !o.is_active ? <Badge>inactive</Badge> : Date.parse(o.ends_at) <= now ? <Badge color="red">expired</Badge> : Date.parse(o.starts_at) > now ? <Badge color="blue">scheduled</Badge> : <Badge color="green">live</Badge>;
  return (
    <>
      <PageHeader title="Offers & Promotions" description="Live offers appear on the website automatically and disappear when they expire or are deactivated." actions={<LinkButton href="/admin/offers/new"><Plus className="size-4" /> New offer</LinkButton>} />
      {(data ?? []).length === 0 ? <EmptyState title="No offers yet" /> : (
        <Table head={["Offer", "Placement", "Window", "Priority", "Status"]}>
          {data!.map((o) => (
            <tr key={o.id} className="hover:bg-slate-50">
              <Td><Link href={`/admin/offers/${o.id}`} className="font-medium text-slate-900 hover:text-primary-dark">{o.title}</Link></Td>
              <Td className="text-xs">{o.placement.replace(/_/g, " ")}</Td>
              <Td className="text-xs text-slate-500">{fmtDateTime(o.starts_at)} → {fmtDateTime(o.ends_at)}</Td>
              <Td>{o.priority}</Td>
              <Td>{state(o)}</Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
