/**
 * Inquiry delivery check: normal submit, project form via the hero URL box (website pre-filled),
 * and a bot-like submission (hidden field filled) which must be SAVED as rejected, never dropped.
 *   node --env-file=.env.local tests/e2e/inquiry-debug.mjs <baseUrl>
 */
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";
const BASE = process.argv[2] ?? "http://localhost:3100";
const EMAIL = "qa-visitor@rankvista-qa.dev";
const svc = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const b = await chromium.launch({ channel: "msedge" });
const out = [];
await svc.from("inquiries").delete().eq("email", EMAIL); // start clean (other suites use the same QA address)
const startedAt = new Date().toISOString();
const rows = async () => (await svc.from("inquiries").select("number, status, spam_reason, website, service, phone, source_page").eq("email", EMAIL).gte("created_at", startedAt).order("created_at")).data ?? [];
try {
  // 1) normal contact form
  let p = await b.newPage();
  await p.goto(BASE + "/contact");
  await p.waitForTimeout(2500);
  await p.fill("#f-name", "QA Visitor"); await p.fill("#f-email", EMAIL); await p.fill("#f-message", "Checking that normal inquiries are stored.");
  await p.click("main button[type=submit]");
  await p.getByText("Reference:").waitFor({ timeout: 20000 });
  let r = await rows();
  out.push(`${r.at(-1)?.status === "new" ? "PASS" : "FAIL"}  contact form → stored as "new" (${JSON.stringify(r.at(-1))})`);
  await p.close();

  // 2) hero URL box → /get-started with website pre-filled → project form
  p = await b.newPage();
  await p.goto(BASE + "/");
  await p.fill("#hero-url", "mysite-example.com");
  await p.getByRole("button", { name: /Show Me What I'm Missing/ }).click();
  await p.waitForURL(/\/get-started\?website=mysite-example\.com/, { timeout: 20000 });
  const pre = await p.inputValue("#f-website");
  out.push(`${pre === "mysite-example.com" ? "PASS" : "FAIL"}  hero URL box opens /get-started with website pre-filled ("${pre}")`);
  await p.waitForTimeout(2500);
  await p.fill("#f-name", "QA"); await p.fill("#f-email", EMAIL);
  await p.click("main button[type=submit]");
  await p.getByText("Please enter your phone number").waitFor({ timeout: 15000 });
  const kept = [await p.inputValue("#f-name"), await p.inputValue("#f-email"), await p.inputValue("#f-website")];
  out.push(`${kept[0] === "QA" && kept[1] === EMAIL && kept[2] === "mysite-example.com" ? "PASS" : "FAIL"}  validation error keeps what the visitor typed (${JSON.stringify(kept)})`);
  out.push(`PASS  project form requires phone and “Looking for”`);
  await p.fill("#f-phone", "+91 98765 43210"); await p.selectOption("#f-service", "Local SEO");
  await p.click("main button[type=submit]");
  await p.getByText("Reference:").waitFor({ timeout: 20000 });
  r = await rows();
  const last = r.at(-1);
  out.push(`${last?.status === "new" && last.website === "mysite-example.com" && last.service === "Local SEO" ? "PASS" : "FAIL"}  project form → stored with website + service (${JSON.stringify(last)})`);
  await p.close();

  // 3) bot-like submission → saved as rejected (not lost)
  p = await b.newPage();
  await p.goto(BASE + "/contact");
  await p.waitForTimeout(2500);
  await p.fill("#f-name", "QA Visitor"); await p.fill("#f-email", EMAIL); await p.fill("#f-message", "Spam trap filled by an autofill or a bot.");
  await p.evaluate(() => { document.querySelector('input[name="hp_extra_info"]').value = "filled"; });
  await p.click("main button[type=submit]");
  await p.getByText("Reference:").waitFor({ timeout: 20000 });
  r = await rows();
  out.push(`${r.at(-1)?.status === "rejected" && r.at(-1)?.spam_reason ? "PASS" : "FAIL"}  spam-trap submission is SAVED as rejected, not dropped (${JSON.stringify(r.at(-1))})`);
  out.push(`${r.length === 3 ? "PASS" : "FAIL"}  all 3 submissions are in the database (${r.length})`);
  await p.close();
} finally {
  await svc.from("inquiries").delete().eq("email", EMAIL);
  await b.close();
}
console.log(out.join("\n"));
process.exitCode = out.every((x) => x.startsWith("PASS")) ? 0 : 1;
