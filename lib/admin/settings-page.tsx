import "server-only";
import { serverClient } from "@/lib/supabase/server";
import { ARRAY_KEYS, SETTINGS_SCHEMAS } from "./settings-schemas";
import { SettingsEditor } from "@/components/admin/SettingsEditor";
import { seedSettings } from "@/lib/content/seed/settings";
import type { Staff } from "@/lib/auth/dal";

const DEFAULTS: Record<string, unknown> = {
  general: seedSettings.general, branding: seedSettings.branding, contact: seedSettings.contact, analytics: seedSettings.analytics,
  maintenance: seedSettings.maintenance, top_bar: seedSettings.topBar, header_ctas: seedSettings.headerCtas, footer: seedSettings.footer,
  whatsapp: seedSettings.whatsapp, seo_defaults: seedSettings.seoDefaults, popup: seedSettings.popup,
};

/** Renders a SettingsEditor card for each key the user may edit. */
export async function SettingsCards({ keys, staff }: { keys: string[]; staff: Staff }) {
  const db = await serverClient();
  const { data } = await db.from("website_settings").select("key, value").in("key", keys);
  const byKey = new Map((data ?? []).map((r) => [r.key, r.value]));
  return (
    <div className="space-y-6">
      {keys
        .filter((k) => staff.permissions.has(SETTINGS_SCHEMAS[k].permission))
        .map((k) => {
          const s = SETTINGS_SCHEMAS[k];
          const raw = byKey.get(k) ?? DEFAULTS[k];
          const initial = ARRAY_KEYS.has(k) ? { items: raw ?? [] } : { ...(DEFAULTS[k] as object), ...(raw as object) };
          return <SettingsEditor key={k} settingKey={k} title={s.title} description={s.description} fields={s.fields} initial={initial as Record<string, unknown>} />;
        })}
    </div>
  );
}
