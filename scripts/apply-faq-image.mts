/**
 * One-off content update (idempotent): gives the homepage FAQ a starter image (the hero video poster),
 * which switches it to the image + questions layout. Never replaces an image chosen in the admin.
 * Run: node --env-file=.env.local --import tsx scripts/apply-faq-image.mts
 */
import { createClient } from "@supabase/supabase-js";

const IMAGE = { url: "/videos/hero-poster.jpg", alt: "Our team planning an SEO strategy", width: 1280, height: 720 };
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const { data: home } = await db.from("pages").select("id, draft").eq("slug", "").single();
const { data: secs } = await db.from("page_sections").select("id, data").eq("page_id", home!.id).eq("type", "faq");
for (const s of secs ?? []) {
  const d = s.data as { image?: { url?: string } | null };
  if (d.image?.url) { console.log("FAQ already has an image — unchanged"); continue; }
  const u = await db.from("page_sections").update({ data: { ...d, image: IMAGE } }).eq("id", s.id);
  console.log("live homepage FAQ:", u.error?.message ?? "starter image added");
}
const draft = home!.draft as { sections?: { type: string; data: { image?: { url?: string } | null } }[] } | null;
if (draft?.sections?.some((s) => s.type === "faq" && !s.data.image?.url)) {
  for (const s of draft.sections) if (s.type === "faq" && !s.data.image?.url) s.data = { ...s.data, image: IMAGE };
  console.log("draft:", (await db.from("pages").update({ draft }).eq("id", home!.id)).error?.message ?? "updated");
}
