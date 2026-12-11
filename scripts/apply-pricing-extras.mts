/**
 * One-off content update (idempotent): adds the Monthly/Yearly toggle (2 months free) and the
 * "Compare every feature" table to the homepage pricing section. Plans and prices are not touched,
 * and sections that already have a comparison table are left alone.
 * Run: node --env-file=.env.local --import tsx scripts/apply-pricing-extras.mts
 */
import { createClient } from "@supabase/supabase-js";
import { PRICING_EXTRAS } from "../lib/content/seed/pages.ts";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
type Data = { compare?: unknown[]; yearlyMonthsFree?: number; plans?: { name: string }[] };
const expected = ["SEO", "PPC", "AI SEO", "Digital Marketing"];
const fits = (d: Data) => !d.compare?.length && JSON.stringify((d.plans ?? []).map((p) => p.name)) === JSON.stringify(expected);

const { data: home } = await db.from("pages").select("id, draft").eq("slug", "").single();
const { data: secs } = await db.from("page_sections").select("id, data").eq("page_id", home!.id).eq("type", "pricing");
for (const s of secs ?? []) {
  const d = s.data as Data;
  if (!fits(d)) { console.log("live pricing: already customised or plans changed — left unchanged"); continue; }
  const u = await db.from("page_sections").update({ data: { ...d, ...PRICING_EXTRAS } }).eq("id", s.id);
  console.log("live pricing:", u.error?.message ?? "toggle + comparison added");
}
const draft = home!.draft as { sections?: { type: string; data: Data }[] } | null;
if (draft?.sections) {
  let changed = false;
  for (const s of draft.sections) if (s.type === "pricing" && fits(s.data)) { s.data = { ...s.data, ...PRICING_EXTRAS }; changed = true; }
  if (changed) console.log("draft:", (await db.from("pages").update({ draft }).eq("id", home!.id)).error?.message ?? "updated");
}
