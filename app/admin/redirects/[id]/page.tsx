import { notFound } from "next/navigation";
import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { Card, PageHeader, fmtDateTime } from "@/components/admin/ui";
import { RedirectForm } from "./RedirectForm";

export const metadata = { title: "Edit redirect" };

export default async function RedirectEdit(props: PageProps<"/admin/redirects/[id]">) {
  await requirePage("redirects.manage");
  const { id } = await props.params;
  let initial: Record<string, unknown> = { source_path: "", destination: "", status_code: "301", is_enabled: true, notes: "" };
  let history: { id: string; action: string; before: Record<string, unknown> | null; after: Record<string, unknown> | null; created_at: string }[] = [];
  if (id !== "new") {
    const db = await serverClient();
    const { data } = await db.from("redirects").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    initial = { ...data, status_code: String(data.status_code), notes: data.notes ?? "" };
    history = (await db.from("redirect_history").select("id, action, before, after, created_at").eq("redirect_id", id).order("created_at", { ascending: false }).limit(20)).data ?? [];
  }
  return (
    <>
      <PageHeader title={id === "new" ? "New redirect" : "Edit redirect"} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <RedirectForm id={id === "new" ? null : id} initial={initial} />
        {id !== "new" && (
          <Card title="History">
            {history.length === 0 ? <p className="text-sm text-slate-500">No history.</p> : (
              <ul className="space-y-3 text-sm">
                {history.map((h) => (
                  <li key={h.id}>
                    <p className="font-medium capitalize text-slate-700">{h.action}</p>
                    <p className="font-mono text-xs text-slate-500">{String(h.after?.source_path ?? h.before?.source_path)} → {String(h.after?.destination ?? h.before?.destination)} ({String(h.after?.status_code ?? h.before?.status_code)}{h.after && !h.after.is_enabled ? ", disabled" : ""})</p>
                    <p className="text-xs text-slate-400">{fmtDateTime(h.created_at)}</p>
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
