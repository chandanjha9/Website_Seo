/**
 * One-off content update (idempotent): enables the hero website box on the homepage and creates
 * the /get-started page with the project form. Run: node --env-file=.env.local --import tsx scripts/apply-get-started.mts
 */
import { createClient } from "@supabase/supabase-js";
import { PROJECT_FORM_DATA } from "../lib/content/seed/pages.ts";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

const { data: home } = await db.from("pages").select("id").eq("slug", "").single();
const { data: hero } = await db.from("page_sections").select("id, data").eq("page_id", home!.id).eq("type", "hero").order("sort_order").limit(1).single();
const heroData = { ...(hero!.data as Record<string, unknown>), ctas: [], urlForm: { enabled: true, placeholder: "yourwebsite.com", buttonLabel: "Show Me What I'm Missing", targetPage: "/get-started" } };
const u = await db.from("page_sections").update({ data: heroData }).eq("id", hero!.id);
console.log("homepage hero:", u.error?.message ?? "URL box enabled");

const { data: existing } = await db.from("pages").select("id").eq("slug", "get-started").maybeSingle();
if (existing) {
  console.log("/get-started already exists — left unchanged");
} else {
  const { data: page, error } = await db.from("pages").insert({
    title: "Get Started", slug: "get-started", template: "landing", status: "published", is_enabled: true, robots: "index", sort_order: 15, published_at: new Date().toISOString(),
    banner: { title: "Get Your Free *Growth Plan*", description: "Share a few details and a strategist will review your website and reply within 1 business day." },
    meta_title: "Get Your Free Growth Plan", meta_description: "Tell us about your website and goals. Get a free SEO review and a personalised growth plan within 1 business day.",
  }).select("id").single();
  if (error) throw error;
  const s = await db.from("page_sections").insert({ page_id: page.id, type: "project_form", data: PROJECT_FORM_DATA, style: { background: "primary" }, is_enabled: true, sort_order: 1 });
  console.log("/get-started:", s.error?.message ?? "created");
}
