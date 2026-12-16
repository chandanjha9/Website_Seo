/**
 * One-off content update (idempotent): adds the "social wall" testimonials section to /why-choose-us,
 * just before its call-to-action band. Reuses the clearly-marked sample reviews from the homepage wall.
 * Run: node --env-file=.env.local --import tsx scripts/apply-why-social-wall.mts
 */
import { createClient } from "@supabase/supabase-js";
import { REVIEW_WALL_DATA } from "../lib/content/seed/pages.ts";

const DATA = {
  layout: "social",
  eyebrow: "Client love",
  title: "Brands *grow* with us every day",
  subtitle: "Real words from the teams we work with. Sample reviews shown — replace them with your own in the admin panel.",
  labels: { bar: "Growing brands across India trust us with their search" },
  items: REVIEW_WALL_DATA.items,
};
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const { data: page } = await db.from("pages").select("id, draft").eq("slug", "why-choose-us").single();
const { data: secs } = await db.from("page_sections").select("id, type, sort_order, data").eq("page_id", page!.id).order("sort_order");
if ((secs ?? []).some((s) => s.type === "testimonials" && (s.data as { layout?: string }).layout === "social")) {
  console.log("/why-choose-us already has the social wall — unchanged");
} else {
  const cta = (secs ?? []).find((s) => s.type === "cta");
  const at = cta ? cta.sort_order : ((secs ?? []).at(-1)?.sort_order ?? 0) + 1;
  for (const s of [...(secs ?? [])].reverse()) if (s.sort_order >= at) await db.from("page_sections").update({ sort_order: s.sort_order + 1 }).eq("id", s.id);
  const ins = await db.from("page_sections").insert({ page_id: page!.id, type: "testimonials", data: DATA, style: { background: "surface" }, is_enabled: true, sort_order: at });
  console.log("/why-choose-us:", ins.error?.message ?? "social wall added before the CTA");
}
const draft = page!.draft as { sections?: { type: string; data: { layout?: string }; [k: string]: unknown }[] } | null;
if (draft?.sections && !draft.sections.some((s) => s.type === "testimonials" && s.data.layout === "social")) {
  const i = draft.sections.findIndex((s) => s.type === "cta");
  draft.sections.splice(i < 0 ? draft.sections.length : i, 0, { client_id: `social-${Date.now()}`, type: "testimonials", is_enabled: true, style: { background: "surface" }, data: DATA });
  console.log("draft:", (await db.from("pages").update({ draft }).eq("id", page!.id)).error?.message ?? "updated");
}
