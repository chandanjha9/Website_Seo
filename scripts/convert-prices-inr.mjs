/**
 * One-off: converts placeholder USD prices to INR in live page sections (DB) and the seed file.
 *   node --env-file=.env.local scripts/convert-prices-inr.mjs
 * Prices remain editable in Admin → Pages (pricing sections).
 */
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const MAP = [
  ["Up to $2,000", "Up to ₹1,50,000"], ["Up to $7,500", "Up to ₹6,00,000"], ["Up to $20,000", "Up to ₹15,00,000"],
  ["$299", "₹24,999"], ["$249", "₹19,999"], ["$399", "₹32,999"], ["$499", "₹39,999"],
  ["$449", "₹36,999"], ["$549", "₹44,999"], ["$799", "₹64,999"],
];
const convert = (s) => MAP.reduce((acc, [from, to]) => acc.split(from).join(to), s);

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data: secs, error } = await db.from("page_sections").select("id, type, data, pages(slug)");
if (error) throw error;
let changed = 0;
for (const s of secs) {
  const before = JSON.stringify(s.data);
  const after = convert(before);
  if (after !== before) {
    const { error: e } = await db.from("page_sections").update({ data: JSON.parse(after) }).eq("id", s.id);
    console.log(`${e ? "ERROR" : "updated"}  /${s.pages?.slug ?? ""} ${s.type}${e ? " " + e.message : ""}`);
    changed++;
  }
}
const leftover = secs.filter((s) => /\$\d/.test(convert(JSON.stringify(s.data)))).length;
console.log(`${changed} sections converted; sections still containing $<digit>: ${leftover}`);

const f = "lib/content/seed/pages.ts";
const src = fs.readFileSync(f, "utf8");
fs.writeFileSync(f, convert(src));
console.log(`seed file: ${(src.match(/\$\d/g) || []).length} → ${(convert(src).match(/\$\d/g) || []).length} dollar amounts`);
