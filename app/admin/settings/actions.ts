"use server";

import { serverClient } from "@/lib/supabase/server";
import { check, runAction, type ActionResult } from "@/lib/admin/action";
import { ARRAY_KEYS, SETTINGS_SCHEMAS } from "@/lib/admin/settings-schemas";
import { normalizeWhatsappNumber } from "@/lib/utils";
import { TAGS } from "@/lib/content/tags";

const HEX = /^#[0-9a-f]{6}$/i;
const GA = /^G-[A-Z0-9]{4,20}$/;
const urlOk = (v: unknown) => !v || (typeof v === "string" && (v.startsWith("/") || /^https?:\/\//i.test(v)));

function validate(key: string, value: Record<string, unknown>) {
  if (key === "branding") {
    for (const [k, v] of Object.entries(value)) if (!HEX.test(String(v))) throw new Error(`${k}: use a 6-digit hex colour like #1ea8aa`);
  }
  if (key === "analytics" && value.gaMeasurementId && !GA.test(String(value.gaMeasurementId))) throw new Error("Google Analytics ID must look like G-XXXXXXXXXX");
  if (key === "whatsapp") {
    if (value.enabled && !normalizeWhatsappNumber(String(value.number ?? ""))) throw new Error("Enter a valid WhatsApp number with country code (8–15 digits).");
    value.number = normalizeWhatsappNumber(String(value.number ?? "")) ?? "";
    value.pageOverrides = ((value.pageOverrides as { path: string; number?: string; message?: string }[]) ?? []).map((o) => {
      if (!o.path?.startsWith("/")) throw new Error("Override paths must start with /");
      if (o.number && !normalizeWhatsappNumber(o.number)) throw new Error(`Invalid WhatsApp number for ${o.path}`);
      return { path: o.path.trim(), number: o.number ? normalizeWhatsappNumber(o.number)! : undefined, message: o.message || undefined };
    });
  }
  if (key === "contact" && value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value.email))) throw new Error("Enter a valid contact email.");
  if (key === "general" && !urlOk(value.siteUrl)) throw new Error("Website URL must start with http(s)://");
  if (key === "popup") {
    const delay = Number(value.delaySeconds);
    if (!Number.isFinite(delay) || delay < 0 || delay > 600) throw new Error("Popup delay must be between 0 and 600 seconds.");
    value.delaySeconds = Math.round(delay);
    if (value.enabled && !String(value.title ?? "").trim()) throw new Error("Give the popup a title before enabling it.");
    const cta = value.cta as { url?: string; label?: string } | null;
    if (value.content === "button" && value.enabled && (!cta?.label || !cta?.url)) throw new Error("Add the button text and link, or switch the popup content to “Lead form”.");
    if (cta?.url && !urlOk(cta.url) && cta.url !== "whatsapp:") throw new Error("Popup button link must be a path (/…), http(s) URL or whatsapp:");
    for (const k of ["paths", "excludePaths"] as const) {
      const list = ((value[k] as string[]) ?? []).map((p) => p.trim()).filter(Boolean);
      for (const p of list) if (!p.startsWith("/")) throw new Error(`Popup page paths must start with / (got “${p}”).`);
      value[k] = list;
    }
    if (value.showOn === "paths" && value.enabled && (value.paths as string[]).length === 0) throw new Error("Add at least one page path, or choose “All pages”.");
    value.services = ((value.services as string[]) ?? []).map((s) => s.trim()).filter(Boolean);
  }
  if (key === "header_ctas") {
    for (const c of (value.items as { url: string }[]) ?? []) if (!urlOk(c.url)) throw new Error("Button links must be a path (/…) or http(s) URL.");
  }
}

export async function saveSetting(key: string, raw: Record<string, unknown>): Promise<ActionResult> {
  const schema = SETTINGS_SCHEMAS[key];
  if (!schema) return { ok: false, error: "Unknown setting." };
  return runAction(schema.permission, async (staff) => {
    const value = structuredClone(raw);
    validate(key, value);
    const stored = ARRAY_KEYS.has(key) ? (value.items ?? []) : value;
    const db = await serverClient();
    // RLS checks the per-key permission again (can_manage_setting).
    check(await db.from("website_settings").upsert({ key, value: stored, is_public: true, updated_by: staff.id }, { onConflict: "key" }));
    return { message: `${schema.title} saved — the live website is updated.`, tags: [TAGS.settings] };
  });
}
