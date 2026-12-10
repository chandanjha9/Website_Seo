import Link from "next/link";
import { requirePage } from "@/lib/auth/dal";
import { PageHeader } from "@/components/admin/ui";
import { NotificationLog } from "./NotificationLog";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  await requirePage("notifications.manage");
  return (
    <>
      <PageHeader
        title="Notification Settings & Logs"
        description="Every inquiry is saved first; alerts are queued and retried automatically (1, 5, 15, 60, 240 min) if Telegram is unavailable."
        actions={<Link href="/admin/telegram" className="text-sm font-medium text-primary-dark hover:underline">Telegram settings →</Link>}
      />
      <NotificationLog />
    </>
  );
}
