import { Wrench } from "lucide-react";
import type { WebsiteSettings } from "@/lib/content/types";
import { Logo } from "@/components/ui/Logo";

export function MaintenanceScreen({ settings }: { settings: WebsiteSettings }) {
  return (
    <main className="grid min-h-screen place-items-center bg-primary-soft px-6 text-center">
      <div className="max-w-lg">
        <div className="flex justify-center"><Logo general={settings.general} /></div>
        <span className="mx-auto mt-10 grid size-16 place-items-center rounded-2xl bg-white text-primary shadow-[var(--shadow-card)]">
          <Wrench className="size-8" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-3xl">{settings.maintenance.title}</h1>
        <p className="mt-3 text-muted">{settings.maintenance.message}</p>
        <p className="mt-6 text-sm text-muted">
          Need help now? <a href={`mailto:${settings.contact.email}`} className="font-medium text-primary-dark underline">{settings.contact.email}</a>
        </p>
      </div>
    </main>
  );
}
