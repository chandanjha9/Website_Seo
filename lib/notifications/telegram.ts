import "server-only";
import { adminClient } from "@/lib/supabase/admin";

/**
 * Telegram notifications — server-side only.
 * The bot token lives in Supabase Vault and is read with the service role; it never reaches a browser.
 * Inquiries are saved first; a DB trigger queues an outbox row in the same transaction, and this worker
 * claims rows atomically (FOR UPDATE SKIP LOCKED), so a notification is never lost or sent twice.
 */

const API = "https://api.telegram.org";
const BACKOFF_MIN = [1, 5, 15, 60, 240]; // minutes between retries

export const escapeHtml = (s: unknown) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

export async function getBotToken(): Promise<string | null> {
  const { data, error } = await adminClient().rpc("get_integration_secret", { p_name: "telegram_bot_token" });
  if (error) throw new Error(`Vault read failed: ${error.message}`);
  return (data as string | null) || null;
}

export async function telegramCall<T = unknown>(token: string, method: string, body?: Record<string, unknown>): Promise<{ ok: boolean; status: number; result?: T; description?: string }> {
  const res = await fetch(`${API}/bot${token}/${method}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: T; description?: string };
  return { ok: Boolean(json.ok), status: res.status, result: json.result, description: json.description };
}

export function formatInquiry(p: Record<string, unknown>) {
  const when = new Date(String(p.created_at ?? Date.now())).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  const line = (label: string, v: unknown) => (v ? `<b>${label}:</b> ${escapeHtml(v)}\n` : "");
  return (
    `🔔 <b>New inquiry #${escapeHtml(p.number)}</b>\n\n` +
    line("Name", p.name) +
    line("Email", p.email) +
    line("Phone", p.phone) +
    line("Website", p.website) +
    line("Service", p.service) +
    `<b>Received:</b> ${escapeHtml(when)} IST\n\n` +
    `<b>Message:</b>\n${escapeHtml(String(p.message ?? "").slice(0, 3000))}`
  );
}

/** Processes due outbox rows. Safe to call concurrently (rows are claimed atomically). */
export async function processOutbox(limit = 10): Promise<{ sent: number; failed: number; skipped?: string }> {
  const db = adminClient();
  const { data: settings } = await db.from("notification_settings").select("is_enabled, config").eq("channel", "telegram").maybeSingle();
  const chatId = String((settings?.config as { chat_id?: string } | null)?.chat_id ?? "").trim();
  if (!settings?.is_enabled) return { sent: 0, failed: 0, skipped: "Telegram notifications are disabled" };
  const token = await getBotToken();
  if (!token || !chatId) return { sent: 0, failed: 0, skipped: "Bot token or chat ID not configured" };

  const { data: rows, error } = await db.rpc("claim_notifications", { p_limit: limit });
  if (error) throw new Error(error.message);
  let sent = 0;
  let failed = 0;
  for (const row of (rows ?? []) as { id: string; channel: string; payload: Record<string, unknown>; attempts: number }[]) {
    if (row.channel !== "telegram") continue;
    let ok = false;
    let code = 0;
    let err: string | null = null;
    try {
      const r = await telegramCall(token, "sendMessage", { chat_id: chatId, text: formatInquiry(row.payload), parse_mode: "HTML", disable_web_page_preview: true });
      ok = r.ok;
      code = r.status;
      err = r.ok ? null : r.description ?? `HTTP ${r.status}`;
    } catch (e) {
      err = e instanceof Error ? e.message : String(e);
    }
    const delay = BACKOFF_MIN[Math.min(row.attempts - 1, BACKOFF_MIN.length - 1)];
    await db
      .from("notification_outbox")
      .update(ok ? { status: "sent", sent_at: new Date().toISOString(), last_error: null } : { status: "failed", last_error: err, next_attempt_at: new Date(Date.now() + delay * 60_000).toISOString() })
      .eq("id", row.id);
    await db.from("notification_logs").insert({ outbox_id: row.id, channel: "telegram", success: ok, response_code: code || null, error: err });
    if (ok) sent++;
    else failed++;
  }
  return { sent, failed };
}
