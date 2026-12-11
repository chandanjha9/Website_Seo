/**
 * One-off content update (idempotent): turns the homepage "Ready to grow your organic traffic?" band
 * into the "talk to our strategists" WhatsApp team card. Only touches that untouched default band.
 * Run: node --env-file=.env.local --import tsx scripts/apply-team-cta.mts
 */
import { createClient } from "@supabase/supabase-js";
import { TEAM_CTA_DATA } from "../lib/content/seed/pages.ts";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const isDefault = (d: { title?: string; layout?: string }) => d.title === "Ready to grow your organic traffic?" && d.layout !== "team";
const { data: home } = await db.from("pages").select("id, draft").eq("slug", "").single();
const { data: secs } = await db.from("page_sections").select("id, data").eq("page_id", home!.id).eq("type", "cta");
for (const s of secs ?? []) {
  if (!isDefault(s.data as { title?: string })) continue;
  const u = await db.from("page_sections").update({ data: TEAM_CTA_DATA, style: { background: "surface" } }).eq("id", s.id);
  console.log("live homepage CTA:", u.error?.message ?? "switched to team card");
}
const draft = home!.draft as { sections?: { type: string; data: { title?: string }; style?: unknown }[] } | null;
if (draft?.sections?.some((s) => s.type === "cta" && isDefault(s.data))) {
  for (const s of draft.sections) if (s.type === "cta" && isDefault(s.data)) { s.data = TEAM_CTA_DATA; s.style = { background: "surface" }; }
  console.log("draft:", (await db.from("pages").update({ draft }).eq("id", home!.id)).error?.message ?? "updated");
}
