import { requirePage } from "@/lib/auth/dal";
import { serverClient } from "@/lib/supabase/server";
import { Card, PageHeader } from "@/components/admin/ui";
import { NotificationLog } from "../notifications/NotificationLog";
import { TelegramForm } from "./TelegramForm";

export const metadata = { title: "Telegram" };

export default async function TelegramPage() {
  await requirePage("telegram.manage");
  const db = await serverClient();
  const [{ data: settings }, { data: status }] = await Promise.all([
    db.from("notification_settings").select("is_enabled, config").eq("channel", "telegram").maybeSingle(),
    db.rpc("integration_secret_status", { p_name: "telegram_bot_token" }),
  ]);
  const s = status as { configured: boolean; updated_at: string | null } | null;
  return (
    <>
      <PageHeader title="Telegram Notifications" description="Get an instant Telegram message for every new website inquiry. The bot token is encrypted in Supabase Vault and never sent to the browser." />
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <TelegramForm
          tokenConfigured={Boolean(s?.configured)}
          tokenUpdatedAt={s?.updated_at ?? null}
          chatId={String((settings?.config as { chat_id?: string } | null)?.chat_id ?? "")}
          enabled={Boolean(settings?.is_enabled)}
        />
        <Card title="How to set up (2 minutes)">
          <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-600">
            <li>In Telegram, open <b>@BotFather</b>, send <code>/newbot</code> and follow the steps.</li>
            <li>Copy the <b>bot token</b> it gives you and paste it here, then <b>Save</b>.</li>
            <li>Open your new bot in Telegram and press <b>Start</b> (or add the bot to your team group and send a message there).</li>
            <li>Click <b>Detect chat ID</b>, choose your chat, <b>Save</b>.</li>
            <li>Click <b>Send test message</b>, then turn notifications <b>on</b>.</li>
          </ol>
        </Card>
      </div>
      <div className="mt-6"><NotificationLog limit={20} /></div>
    </>
  );
}
