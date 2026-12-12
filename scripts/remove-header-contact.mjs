/**
 * One-off content update (idempotent): removes the "Contact Us" header button, since the menu already
 * has a Contact link. Other header buttons are kept. Run: node --env-file=.env.local scripts/remove-header-contact.mjs
 */
import { createClient } from "@supabase/supabase-js";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data, error } = await db.from("website_settings").select("value").eq("key", "header_ctas").maybeSingle();
if (error) throw error;
const items = Array.isArray(data?.value) ? data.value : [];
console.log("before:", items.map((c) => c.label).join(", ") || "(none)");
const kept = items.filter((c) => !/^contact\s*us$/i.test(String(c.label).trim()));
if (kept.length === items.length) console.log("no Contact Us button — unchanged");
else {
  const u = await db.from("website_settings").update({ value: kept }).eq("key", "header_ctas");
  console.log("after:", u.error?.message ?? kept.map((c) => c.label).join(", "));
}
