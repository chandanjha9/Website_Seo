"use server";

import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { check, runAction, type ActionResult } from "@/lib/admin/action";
import { escapeHtml, getBotToken, processOutbox, telegramCall } from "@/lib/notifications/telegram";

const TOKEN = /^\d{6,12}:[A-Za-z0-9_-]{30,60}$/;

export async function saveTelegram(raw: { token?: string; chat_id: string; is_enabled: boolean }): Promise<ActionResult> {
  return runAction("telegram.manage", async () => {
    const p = z.object({ token: z.string().trim().optional(), chat_id: z.string().trim().max(40), is_enabled: z.boolean() }).parse(raw);
    if (p.token && !TOKEN.test(p.token)) throw new Error("That doesn't look like a bot token (format 123456789:ABC…). Copy it exactly from @BotFather.");
    if (p.chat_id && !/^-?\d{4,20}$|^@[A-Za-z0-9_]{5,32}$/.test(p.chat_id)) throw new Error("Chat ID must be a number (e.g. 123456789 or -100…) or a @channelname.");
    const db = await serverClient();
    if (p.token) check(await db.rpc("set_integration_secret", { p_name: "telegram_bot_token", p_value: p.token }));
    if (p.is_enabled) {
      const status = check(await db.rpc("integration_secret_status", { p_name: "telegram_bot_token" })) as { configured: boolean };
      if (!status.configured) throw new Error("Add the bot token before enabling notifications.");
      if (!p.chat_id) throw new Error("Add the chat ID before enabling notifications.");
    }
    check(await db.from("notification_settings").upsert({ channel: "telegram", is_enabled: p.is_enabled, config: { chat_id: p.chat_id }, events: ["inquiry.created"], updated_at: new Date().toISOString() }, { onConflict: "channel" }));
    return { message: p.token ? "Telegram settings saved. Bot token stored securely in Vault." : "Telegram settings saved." };
  });
}

export async function removeTelegramToken(): Promise<ActionResult> {
  return runAction("telegram.manage", async () => {
    const db = await serverClient();
    check(await db.rpc("set_integration_secret", { p_name: "telegram_bot_token", p_value: "" }));
    check(await db.from("notification_settings").update({ is_enabled: false }).eq("channel", "telegram"));
    return { message: "Bot token removed and notifications disabled." };
  });
}

export async function testTelegram(chatId: string): Promise<ActionResult> {
  return runAction("telegram.manage", async (staff) => {
    const token = await getBotToken();
    if (!token) throw new Error("Save a bot token first.");
    if (!chatId.trim()) throw new Error("Enter a chat ID first.");
    const me = await telegramCall<{ username: string }>(token, "getMe");
    if (!me.ok) throw new Error(`Telegram rejected the bot token: ${me.description ?? me.status}`);
    const r = await telegramCall(token, "sendMessage", {
      chat_id: chatId.trim(),
      text: `✅ <b>Test message</b>\nTelegram notifications are connected for your website.\nSent by ${escapeHtml(staff.fullName)}.`,
      parse_mode: "HTML",
    });
    if (!r.ok) throw new Error(`Bot @${me.result?.username} couldn't send to this chat: ${r.description}. Open the bot in Telegram and press Start (or add it to the group) first.`);
    return { message: `Test message sent by @${me.result?.username}. Check Telegram!` };
  });
}

/** Lists chats that recently messaged the bot, so the admin can pick the chat ID without technical steps. */
export async function detectChats(): Promise<ActionResult<{ chats: { id: string; title: string }[] }>> {
  return runAction("telegram.manage", async () => {
    const token = await getBotToken();
    if (!token) throw new Error("Save a bot token first.");
    const r = await telegramCall<{ message?: { chat: { id: number; title?: string; username?: string; first_name?: string; type: string } }; my_chat_member?: { chat: { id: number; title?: string; type: string } } }[]>(token, "getUpdates", { limit: 50, allowed_updates: ["message", "my_chat_member"] });
    if (!r.ok) throw new Error(r.description ?? "Couldn't read updates (if a webhook is set on this bot, remove it).");
    const map = new Map<string, string>();
    for (const u of r.result ?? []) {
      const c = u.message?.chat ?? u.my_chat_member?.chat;
      if (c) map.set(String(c.id), `${("title" in c && c.title) || ("first_name" in c && c.first_name) || ("username" in c && c.username) || "Chat"} (${c.type})`);
    }
    if (!map.size) throw new Error("No chats found. Send any message to your bot in Telegram (or add it to your group), then try again.");
    return { data: { chats: [...map].map(([id, title]) => ({ id, title })) } };
  });
}

export async function retryFailed(): Promise<ActionResult> {
  return runAction("telegram.manage", async () => {
    const db = await serverClient();
    const n = check(await db.rpc("retry_failed_notifications")) as number;
    const res = await processOutbox(25);
    if (res.skipped) return { message: `${n} re-queued. Not sent: ${res.skipped}.` };
    return { message: `${n} re-queued · ${res.sent} sent · ${res.failed} failed.` };
  });
}
