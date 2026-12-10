import { notFound } from "next/navigation";
import Link from "next/link";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { Card, PageHeader, fmtDateTime } from "@/components/admin/ui";
import { InquiryControls } from "./InquiryControls";

export const metadata = { title: "Inquiry" };

export default async function InquiryDetail(props: PageProps<"/admin/inquiries/[id]">) {
  const staff = await requirePage("inquiries.view");
  const { id } = await props.params;
  const db = await serverClient();
  const { data: q } = await db.from("inquiries").select("*").eq("id", id).maybeSingle();
  if (!q) notFound();
  const [{ data: notes }, { data: staffList }] = await Promise.all([
    db.from("inquiry_notes").select("id, body, created_at, profiles(full_name)").eq("inquiry_id", id).order("created_at"),
    db.from("profiles").select("id, full_name, email").eq("is_active", true).order("full_name"),
  ]);
  const rows: [string, string | null][] = [
    ["Name", q.name], ["Email", q.email], ["Phone", q.phone], ["Website", q.website], ["Service", q.service], ["Page", q.source_page], ["Received", fmtDateTime(q.created_at)],
  ];
  return (
    <>
      <PageHeader title={`Inquiry #${q.number}`} description={`From ${q.name}`} actions={<Link href="/admin/inquiries" className="text-sm text-slate-500 hover:underline">← All inquiries</Link>} />
      {q.spam_reason && (
        <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Auto-flagged as possible spam ({q.spam_reason}) and saved as <b>rejected</b> without a Telegram alert. If this is a real lead, change the status below.
        </p>
      )}
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card title="Details">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-slate-500">{k}</dt>
                  <dd className="break-words text-sm text-slate-800">
                    {k === "Email" && v ? <a href={`mailto:${v}`} className="text-primary-dark hover:underline">{v}</a> : k === "Phone" && v ? <a href={`tel:${v.replace(/\s/g, "")}`} className="text-primary-dark hover:underline">{v}</a> : v || "—"}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">Message</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{q.message}</p>
            </div>
          </Card>
          <Card title={`Internal notes (${notes?.length ?? 0})`}>
            <ul className="space-y-3">
              {(notes ?? []).map((n) => (
                <li key={n.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="whitespace-pre-wrap text-slate-800">{n.body}</p>
                  <p className="mt-1 text-xs text-slate-400">{(n.profiles as unknown as { full_name: string } | null)?.full_name ?? "Staff"} · {fmtDateTime(n.created_at)}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <InquiryControls
          id={q.id}
          status={q.status}
          assignedTo={q.assigned_to}
          clientId={q.client_id}
          staff={(staffList ?? []).map((s) => ({ id: s.id, name: s.full_name || s.email }))}
          canEdit={staff.permissions.has("inquiries.edit")}
          canDelete={staff.permissions.has("inquiries.delete")}
          canConvert={staff.permissions.has("clients.edit")}
        />
      </div>
    </>
  );
}
