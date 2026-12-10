import { serverClient } from "@/lib/supabase/server";
import { Badge, Card, Table, Td, fmtDateTime } from "@/components/admin/ui";
import { RetryButton } from "./RetryButton";

/** Outbox (queued / failed) + delivery log, shared by Telegram and Notifications pages. */
export async function NotificationLog({ limit = 50 }: { limit?: number }) {
  const db = await serverClient();
  const [{ data: outbox }, { data: logs }, { count: failed }] = await Promise.all([
    db.from("notification_outbox").select("id, event, channel, status, attempts, last_error, payload, created_at, sent_at, next_attempt_at").order("created_at", { ascending: false }).limit(limit),
    db.from("notification_logs").select("id, channel, success, response_code, error, created_at").order("created_at", { ascending: false }).limit(limit),
    db.from("notification_outbox").select("id", { count: "exact", head: true }).eq("status", "failed"),
  ]);
  const color = { sent: "green", pending: "blue", processing: "amber", failed: "red" } as const;
  return (
    <div className="space-y-6">
      <Card title="Notification queue" actions={(failed ?? 0) > 0 ? <RetryButton count={failed ?? 0} /> : undefined}>
        {(outbox ?? []).length === 0 ? <p className="text-sm text-slate-500">No notifications yet. They are queued when an inquiry arrives while Telegram is enabled.</p> : (
          <Table head={["Inquiry", "Status", "Attempts", "Queued", "Sent / next try", "Error"]}>
            {outbox!.map((o) => (
              <tr key={o.id}>
                <Td className="text-xs">#{String((o.payload as { number?: number }).number ?? "")} {String((o.payload as { name?: string }).name ?? "")}</Td>
                <Td><Badge color={color[o.status as keyof typeof color] ?? "gray"}>{o.status}</Badge></Td>
                <Td>{o.attempts}</Td>
                <Td className="text-xs text-slate-500">{fmtDateTime(o.created_at)}</Td>
                <Td className="text-xs text-slate-500">{o.status === "sent" ? fmtDateTime(o.sent_at) : o.status === "failed" ? fmtDateTime(o.next_attempt_at) : "—"}</Td>
                <Td className="max-w-xs truncate text-xs text-red-600">{o.last_error ?? ""}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Card title="Delivery log">
        {(logs ?? []).length === 0 ? <p className="text-sm text-slate-500">No delivery attempts yet.</p> : (
          <ul className="divide-y divide-slate-100 text-sm">
            {logs!.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-2">
                <span>{l.success ? <Badge color="green">delivered</Badge> : <Badge color="red">failed</Badge>} <span className="ml-2 text-xs text-slate-500">{l.channel} · HTTP {l.response_code ?? "—"}</span></span>
                <span className="truncate text-xs text-red-600">{l.error}</span>
                <span className="shrink-0 text-xs text-slate-400">{fmtDateTime(l.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
