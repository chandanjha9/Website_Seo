import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { Card, PageHeader, StatusBadge, fmtDateTime } from "@/components/admin/ui";
import { ClientForm } from "./ClientForm";

export const metadata = { title: "Client" };

export default async function ClientDetail(props: PageProps<"/admin/clients/[id]">) {
  const { id } = await props.params;
  const staff = await requirePage(id === "new" ? "clients.edit" : "clients.view");
  const db = await serverClient();
  const { data: staffList } = await db.from("profiles").select("id, full_name, email").eq("is_active", true).order("full_name");
  let initial: Record<string, unknown> = { name: "", company: "", email: "", phone: "", website_url: "", services: [], status: "lead", project_details: "", notes: "", assigned_to: "" };
  let inquiries: { id: string; number: number; service: string | null; status: string; created_at: string }[] = [];
  if (id !== "new") {
    const { data } = await db.from("clients").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    initial = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? (k === "services" ? [] : "")]));
    inquiries = (await db.from("inquiries").select("id, number, service, status, created_at").eq("client_id", id).order("created_at", { ascending: false })).data ?? [];
  }
  return (
    <>
      <PageHeader title={id === "new" ? "Add client" : String(initial.name)} description={id !== "new" ? `Added ${fmtDateTime(String(initial.created_at))}` : undefined} />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <ClientForm
          id={id === "new" ? null : id}
          initial={initial}
          staff={(staffList ?? []).map((s) => ({ value: s.id, label: s.full_name || s.email }))}
          canEdit={staff.permissions.has("clients.edit")}
          canDelete={staff.permissions.has("clients.delete")}
        />
        {id !== "new" && (
          <Card title="Linked inquiries">
            {inquiries.length === 0 ? <p className="text-sm text-slate-500">No inquiries linked yet.</p> : (
              <ul className="divide-y divide-slate-100 text-sm">
                {inquiries.map((q) => (
                  <li key={q.id} className="flex items-center justify-between py-2">
                    <Link href={`/admin/inquiries/${q.id}`} className="hover:text-primary-dark">#{q.number} · {q.service || "General"}</Link>
                    <StatusBadge status={q.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
