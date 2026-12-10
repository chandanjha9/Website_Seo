import { notFound } from "next/navigation";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/ui";
import { OfferForm } from "./OfferForm";
import { isoFromNow } from "@/lib/admin/time";

export const metadata = { title: "Edit offer" };

export default async function OfferEdit(props: PageProps<"/admin/offers/[id]">) {
  await requirePage("offers.manage");
  const { id } = await props.params;
  let initial: Record<string, unknown> = {
    title: "", description: "", placement: "homepage_section", priority: 0, is_active: true, cta: { label: "Claim offer", url: "/free-consultation", variant: "secondary" }, banner: null,
    starts_at: isoFromNow(0), ends_at: isoFromNow(30),
  };
  if (id !== "new") {
    const db = await serverClient();
    const { data } = await db.from("offers").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    initial = data;
  }
  return (
    <>
      <PageHeader title={id === "new" ? "New offer" : "Edit offer"} />
      <OfferForm id={id === "new" ? null : id} initial={initial} />
    </>
  );
}
