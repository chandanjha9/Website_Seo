"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Save, Search, Send, Trash2 } from "lucide-react";
import { Card, btn, fmtDateTime } from "@/components/admin/ui";
import { useToast } from "@/components/admin/Toast";
import { detectChats, removeTelegramToken, saveTelegram, testTelegram } from "./actions";

export function TelegramForm(p: { tokenConfigured: boolean; tokenUpdatedAt: string | null; chatId: string; enabled: boolean }) {
  const [token, setToken] = useState("");
  const [chatId, setChatId] = useState(p.chatId);
  const [enabled, setEnabled] = useState(p.enabled);
  const [chats, setChats] = useState<{ id: string; title: string }[]>([]);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const run = <T,>(fn: () => Promise<{ ok: boolean; message?: string; error?: string; data?: T }>, after?: (d?: T) => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) { if (r.message) toast(r.message, "success"); after?.(r.data); router.refresh(); }
      else toast(r.error ?? "Failed", "error");
    });
  const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
  return (
    <Card title="Connection">
      <div className="space-y-4">
        <div>
          <label htmlFor="tg-token" className="mb-1 block text-xs font-medium text-slate-600">Bot token</label>
          {p.tokenConfigured && (
            <p className="mb-2 flex items-center gap-1.5 text-sm text-emerald-700"><CheckCircle2 className="size-4" /> Token stored securely{p.tokenUpdatedAt && ` (updated ${fmtDateTime(p.tokenUpdatedAt)})`}. Enter a new one only to replace it.</p>
          )}
          <input id="tg-token" type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder={p.tokenConfigured ? "•••••••••• (hidden)" : "123456789:AA…"} className={input} />
        </div>
        <div>
          <label htmlFor="tg-chat" className="mb-1 block text-xs font-medium text-slate-600">Chat ID</label>
          <div className="flex gap-2">
            <input id="tg-chat" value={chatId} onChange={(e) => setChatId(e.target.value)} placeholder="e.g. 123456789 or -100…" className={input} />
            <button type="button" disabled={pending || !p.tokenConfigured} className={btn("secondary")} onClick={() => run<{ chats: { id: string; title: string }[] }>(detectChats, (d) => setChats(d?.chats ?? []))}>
              <Search className="size-4" /> Detect chat ID
            </button>
          </div>
          {chats.length > 0 && (
            <ul className="mt-2 space-y-1">
              {chats.map((c) => (
                <li key={c.id}><button type="button" onClick={() => setChatId(c.id)} className="text-sm text-primary-dark hover:underline">{c.title} — <code>{c.id}</code></button></li>
              ))}
            </ul>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="size-4" /> Send a Telegram message for every new inquiry</label>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <button type="button" disabled={pending} className={btn()} onClick={() => run(() => saveTelegram({ token: token || undefined, chat_id: chatId, is_enabled: enabled }), () => setToken(""))}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save
          </button>
          <button type="button" disabled={pending || !p.tokenConfigured} className={btn("secondary")} onClick={() => run(() => testTelegram(chatId))}><Send className="size-4" /> Send test message</button>
          {p.tokenConfigured && (
            <button type="button" disabled={pending} className={btn("ghost") + " text-red-600"} onClick={() => confirm("Remove the bot token and disable notifications?") && run(removeTelegramToken)}><Trash2 className="size-4" /> Remove token</button>
          )}
        </div>
      </div>
    </Card>
  );
}
