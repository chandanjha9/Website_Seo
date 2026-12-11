/**
 * One-off content update (idempotent): adds the client logo carousel to the homepage, right after
 * the "What We Do" card grid. Does nothing if the homepage already has a logo carousel.
 * Run: node --env-file=.env.local --import tsx scripts/apply-logo-carousel.mts
 */
import { createClient } from "@supabase/supabase-js";
import { LOGO_CAROUSEL_DATA } from "../lib/content/seed/pages.ts";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const { data: home } = await db.from("pages").select("id, draft").eq("slug", "").single();
const { data: secs } = await db.from("page_sections").select("id, type, sort_order, data").eq("page_id", home!.id).order("sort_order");
const existing = (secs ?? []).find((s) => s.type === "logo_carousel");
if (existing) {
  // Refresh it only while it still holds nothing but sample logos (real clients are never overwritten).
  const items = ((existing.data as { items?: { sample?: boolean }[] }).items ?? []);
  if (items.length && items.every((i) => i.sample)) {
    const u = await db.from("page_sections").update({ data: LOGO_CAROUSEL_DATA }).eq("id", existing.id);
    console.log("live homepage:", u.error?.message ?? "sample logos refreshed");
  } else console.log("homepage carousel has real clients — unchanged");
} else {
  const anchor = (secs ?? []).find((s) => s.type === "card_grid" && /leads/i.test(String((s.data as { title?: string }).title)));
  const after = anchor?.sort_order ?? (secs ?? []).at(-1)?.sort_order ?? 0;
  // Make room: shift the following sections down by one.
  for (const s of [...(secs ?? [])].reverse()) if (s.sort_order > after) await db.from("page_sections").update({ sort_order: s.sort_order + 1 }).eq("id", s.id);
  const ins = await db.from("page_sections").insert({ page_id: home!.id, type: "logo_carousel", data: LOGO_CAROUSEL_DATA, style: { background: "white" }, is_enabled: true, sort_order: after + 1 });
  console.log("live homepage:", ins.error?.message ?? `logo carousel added after section #${after}`);
}
// An unpublished draft would drop the new section on the next Publish, so add it there too.
const draft = home!.draft as { sections?: { type: string; data: { title?: string }; [k: string]: unknown }[] } | null;
if (draft?.sections && !draft.sections.some((s) => s.type === "logo_carousel")) {
  const i = draft.sections.findIndex((s) => s.type === "card_grid" && /leads/i.test(String(s.data.title)));
  draft.sections.splice(i + 1, 0, { client_id: `logo-${Date.now()}`, type: "logo_carousel", is_enabled: true, style: { background: "white" }, data: LOGO_CAROUSEL_DATA as never });
  console.log("draft:", (await db.from("pages").update({ draft }).eq("id", home!.id)).error?.message ?? "updated");
}
