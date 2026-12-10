import type { Metadata } from "next";
import { getSettings } from "@/lib/content/repository";
import { MaintenanceScreen } from "@/components/layout/MaintenanceScreen";

/** Served by proxy.ts with HTTP 503 while maintenance mode is on. */
export const metadata: Metadata = { title: "Maintenance", robots: { index: false, follow: false } };

export default async function MaintenancePage() {
  const settings = await getSettings();
  return <MaintenanceScreen settings={settings} />;
}
