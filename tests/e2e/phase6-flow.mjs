/**
 * Phase 6 E2E: Telegram settings + failure-safe outbox, notifications log, backup export, cron auth, tool UI.
 *   node --env-file=.env.local tests/e2e/phase6-flow.mjs <creds.json> [baseUrl]
 * Uses a deliberately INVALID bot token to prove inquiries are never lost when Telegram fails.
 */
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const [credsFile, BASE = "http://localhost:3100"] = process.argv.slice(2);
const creds = JSON.parse(readFileSync(credsFile, "utf8"));
const svc = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const results = [];
const step = async (name, fn) => {
  try { const n = await fn(); results.push(`PASS  ${name}${n ? `  (${n})` : ""}`); }
  catch (e) { results.push(`FAIL  ${name}  → ${String(e.message).split("\n")[0].slice(0, 180)}`); }
};
const expectTrue = (c, m) => { if (!c) throw new Error(m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FAKE_TOKEN = "123456789:AAFakeTokenForAutomatedTestingOnly00000";
const QA_EMAIL = "qa-visitor@rankvista-qa.dev";

const browser = await chromium.launch({ channel: "msedge" });
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
page.on("dialog", (d) => d.accept());
const toast = (text) => page.getByRole("status").getByText(text, { exact: false }).first().waitFor({ timeout: 20000 });

await page.goto(BASE + "/control-panel-access");
await page.fill("#email", creds.admin.email);
await page.fill("#password", creds.admin.password);
await page.click("button[type=submit]");
await page.waitForURL(/\/admin$/, { timeout: 45000 });

await step("cron endpoint rejects requests without the secret", async () => {
  const r = await fetch(BASE + "/api/cron/notifications");
  expectTrue(r.status === 401, `status ${r.status}`);
});

await step("telegram: invalid token format is rejected", async () => {
  await page.goto(BASE + "/admin/telegram");
  await page.fill("#tg-token", "not-a-token");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await toast("doesn't look like a bot token");
});

await step("telegram: cannot enable without a chat ID", async () => {
  await page.fill("#tg-token", FAKE_TOKEN);
  await page.fill("#tg-chat", "");
  await page.getByLabel("Send a Telegram message for every new inquiry").check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await toast("chat ID");
});

await step("telegram: token saved to Vault (never shown again) + enabled", async () => {
  await page.goto(BASE + "/admin/telegram");
  await page.fill("#tg-token", FAKE_TOKEN);
  await page.fill("#tg-chat", "123456789");
  await page.getByLabel("Send a Telegram message for every new inquiry").check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await toast("Bot token stored securely");
  await page.reload();
  await page.getByText("Token stored securely").waitFor();
  const html = await page.content();
  expectTrue(!html.includes(FAKE_TOKEN), "token value leaked into the page");
});

await step("telegram: test message reports the rejected token clearly", async () => {
  await page.getByRole("button", { name: "Send test message" }).click();
  await toast("Telegram rejected the bot token");
});

let inquiryId = null;
await step("inquiry is saved even though Telegram fails; failure is queued + logged", async () => {
  const v = await ctx.newPage();
  await v.goto(BASE + "/contact");
  await v.waitForTimeout(2500); // humans take > 2 s; faster submits are flagged as spam
  await v.fill("#f-name", "QA Visitor");
  await v.fill("#f-email", QA_EMAIL);
  await v.fill("#f-message", "Phase 6 automated test inquiry, please ignore.");
  await v.click("main button[type=submit]");
  await v.getByText("Thank you!").waitFor({ timeout: 20000 });
  await v.close();
  await sleep(6000); // after() sends in the background
  const { data: inq } = await svc.from("inquiries").select("id, number").eq("email", QA_EMAIL).order("created_at", { ascending: false }).limit(1).single();
  expectTrue(inq, "inquiry not saved");
  inquiryId = inq.id;
  const { data: ob } = await svc.from("notification_outbox").select("id, status, attempts, last_error, next_attempt_at").eq("entity_id", inq.id).single();
  expectTrue(ob, "no outbox row");
  expectTrue(ob.status === "failed" && ob.attempts === 1, `outbox status ${ob.status}, attempts ${ob.attempts}`);
  expectTrue(new Date(ob.next_attempt_at) > new Date(), "no retry scheduled");
  const { data: logs } = await svc.from("notification_logs").select("success, response_code").eq("outbox_id", ob.id);
  expectTrue(logs?.length === 1 && logs[0].success === false, "failure not logged");
  return `#${inq.number} saved · Telegram HTTP ${logs[0].response_code} logged · retry scheduled`;
});

await step("duplicate protection: one outbox row per inquiry", async () => {
  const { error } = await svc.from("notification_outbox").insert({ event: "inquiry.created", entity_id: inquiryId, channel: "telegram", payload: {} });
  expectTrue(error && /duplicate/i.test(error.message), "duplicate row was allowed");
});

await step("notifications page shows the failed alert and retry works", async () => {
  await page.goto(BASE + "/admin/notifications");
  await page.getByText("QA Visitor").first().waitFor();
  await page.getByRole("button", { name: /Retry \d+ failed/ }).click();
  await toast("re-queued");
  const { data: ob } = await svc.from("notification_outbox").select("attempts, status").eq("entity_id", inquiryId).single();
  expectTrue(ob.attempts === 1 && ob.status === "failed", `after retry: ${ob.status}/${ob.attempts}`); // re-queued (attempts reset) then failed again with the fake token
});

await step("telegram: remove token disables notifications", async () => {
  await page.goto(BASE + "/admin/telegram");
  await page.getByRole("button", { name: "Remove token" }).click();
  await toast("Bot token removed");
  const { data } = await svc.from("notification_settings").select("is_enabled").eq("channel", "telegram").single();
  expectTrue(data.is_enabled === false, "still enabled");
});

await step("backup: content export downloads valid JSON", async () => {
  await page.goto(BASE + "/admin/backup");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download JSON" }).first().click()]);
  const path = await dl.path();
  const json = JSON.parse(readFileSync(path, "utf8"));
  expectTrue(Array.isArray(json.pages) && json.pages.length > 0 && Array.isArray(json.page_sections), "missing tables");
  return `${json.pages.length} pages, ${json.page_sections.length} sections, ${json.blogs.length} posts`;
});

await step("public tool UI: SEO score checker renders a score", async () => {
  const v = await ctx.newPage();
  await v.goto(BASE + "/tools/seo-score-checker");
  await v.fill("#tool-url", "example.com");
  await v.click("main button[type=submit]");
  await v.getByRole("img", { name: /SEO score: \d+ out of 100/ }).waitFor({ timeout: 40000 });
  await v.close();
});

await step("redirect hit counter increments", async () => {
  const { data: r } = await svc.from("redirects").select("id, source_path, hit_count").eq("source_path", "/seo-services").single();
  await fetch(BASE + "/seo-services", { redirect: "manual" });
  await sleep(2500);
  const { data: r2 } = await svc.from("redirects").select("hit_count").eq("id", r.id).single();
  expectTrue(r2.hit_count === r.hit_count + 1, `${r.hit_count} → ${r2.hit_count}`);
  return `${r.hit_count} → ${r2.hit_count}`;
});

await browser.close();
// cleanup test data
if (inquiryId) {
  const { data: ob } = await svc.from("notification_outbox").select("id").eq("entity_id", inquiryId);
  for (const o of ob ?? []) { await svc.from("notification_logs").delete().eq("outbox_id", o.id); await svc.from("notification_outbox").delete().eq("id", o.id); }
}
await svc.from("inquiries").delete().eq("email", QA_EMAIL);
console.log(results.join("\n"));
console.log(`\n${results.filter((r) => r.startsWith("PASS")).length}/${results.length} passed`);
process.exitCode = results.every((r) => r.startsWith("PASS")) ? 0 : 1;
