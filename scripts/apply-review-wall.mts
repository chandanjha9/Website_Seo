/**
 * One-off content update (idempotent): switches the homepage testimonials section to the
 * review-wall layout with sample reviews. Only touches a section that still holds the original
 * sample testimonials ("Client Name"), so real reviews entered in the admin are never overwritten.
 * Run: node --env-file=.env.local --import tsx scripts/apply-review-wall.mts
 */
import { createClient } from "@supabase/supabase-js";
import { REVIEW_WALL_DATA } from "../lib/content/seed/pages.ts";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
type Sec = { type: string; data: { layout?: string; items?: { name: string }[] } };
const isSample = (d: Sec["data"]) => (d.items ?? []).every((i) => i.name === "Client Name");

const { data: home } = await db.from("pages").select("id, draft").eq("slug", "").single();
const { data: secs } = await db.from("page_sections").select("id, data").eq("page_id", home!.id).eq("type", "testimonials");
for (const s of secs ?? []) {
  const d = s.data as Sec["data"];
  if (d.layout === "wall") { console.log("live section already uses the wall"); continue; }
  if (!isSample(d)) { console.log("live section has real reviews — left unchanged"); continue; }
  const u = await db.from("page_sections").update({ data: REVIEW_WALL_DATA }).eq("id", s.id);
  console.log("live section:", u.error?.message ?? "switched to review wall");
}
// Keep an unpublished draft in step, so the next Publish doesn't bring the old layout back.
const draft = home!.draft as { sections?: Sec[] } | null;
if (draft?.sections) {
  let changed = false;
  for (const s of draft.sections) if (s.type === "testimonials" && s.data.layout !== "wall" && isSample(s.data)) { s.data = REVIEW_WALL_DATA; changed = true; }
  if (changed) {
    const u = await db.from("pages").update({ draft }).eq("id", home!.id);
    console.log("draft:", u.error?.message ?? "updated");
  }
}
