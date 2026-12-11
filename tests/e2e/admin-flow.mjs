/**
 * End-to-end admin test (Edge via playwright-core). Requires a running server and QA accounts.
 *   node tests/e2e/admin-flow.mjs <creds.json> [baseUrl] [screenshotDir]
 */
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import path from "node:path";

const [credsFile, BASE = "http://localhost:3100", SHOTS = ""] = process.argv.slice(2);
const creds = JSON.parse(readFileSync(credsFile, "utf8"));
const results = [];
const step = async (name, fn) => {
  try {
    const note = await fn();
    results.push(`PASS  ${name}${note ? `  (${note})` : ""}`);
  } catch (e) {
    results.push(`FAIL  ${name}  → ${String(e.message).split("\n")[0].slice(0, 160)}`);
  }
};
const status = async (p) => (await fetch(BASE + p, { redirect: "manual" })).status;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const expectTrue = (cond, msg) => { if (!cond) throw new Error(msg); };

// 1×1 PNG for the media upload test
function pixelPng() {
  const crc = (buf) => { let c, crcv = ~0; for (const b of buf) { c = (crcv ^ b) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcv = (crcv >>> 8) ^ c; } return ~crcv >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(Buffer.from([0, 30, 168, 170]))), chunk("IEND", Buffer.alloc(0))]);
}

const browser = await chromium.launch({ channel: "msedge" });
const errors = [];
const newPage = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const p = await ctx.newPage();
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => errors.push(e.message));
  return p;
};
const login = async (p, route, who) => {
  await p.goto(BASE + route, { waitUntil: "networkidle" }); // form must be hydrated before typing
  await p.fill("#email", who.email);
  await p.fill("#password", who.password);
  await p.click("button[type=submit]");
};
const toast = (p, text) => p.getByRole("status").getByText(text, { exact: false }).first().waitFor({ timeout: 15000 });

/* ---------------- Access control ---------------- */
await step("signed-out /admin redirects to staff login", async () => {
  const r = await fetch(BASE + "/admin", { redirect: "manual" });
  expectTrue(r.status === 307 && r.headers.get("location")?.includes("/staff-access"), `got ${r.status}`);
});

const staffPage = await newPage();
await step("staff account is refused on the administrator login", async () => {
  await login(staffPage, "/control-panel-access", creds.staff);
  await staffPage.getByText("doesn't have administrator access").waitFor({ timeout: 15000 });
});
await step("staff account signs in on the staff login", async () => {
  await login(staffPage, "/staff-access", creds.staff);
  try {
    await staffPage.waitForURL(/\/admin$/, { timeout: 45000 });
  } catch {
    const alerts = await staffPage.locator("[role=alert]").allInnerTexts().catch(() => []);
    throw new Error(`still at ${staffPage.url()} · alert: ${alerts.join(" | ") || "none"}`);
  }
});
await step("content editor sidebar hides Users / Roles / Inquiries", async () => {
  const nav = await staffPage.locator("aside nav").innerText();
  expectTrue(nav.includes("Pages & Content") && !nav.includes("Users") && !nav.includes("Roles") && !nav.includes("Inquiries"), "unexpected menu items");
});
await step("content editor is blocked from /admin/users", async () => {
  await staffPage.goto(BASE + "/admin/users");
  await staffPage.waitForURL(/denied=1/, { timeout: 15000 });
});
await step("content editor sees no Publish button (draft-only role)", async () => {
  await staffPage.goto(BASE + "/admin/homepage");
  await staffPage.getByRole("button", { name: "Save draft" }).waitFor({ timeout: 15000 });
  expectTrue((await staffPage.getByRole("button", { name: "Publish" }).count()) === 0, "Publish visible");
});

/* ---------------- Admin flows ---------------- */
const admin = await newPage();
await step("super admin signs in on /control-panel-access", async () => {
  await login(admin, "/control-panel-access", creds.admin);
  await admin.waitForURL(/\/admin$/, { timeout: 45000 });
  await admin.getByText("Inquiries today").waitFor();
  if (SHOTS) await admin.screenshot({ path: path.join(SHOTS, "admin-dashboard.png"), fullPage: true });
});

const slug = `qa-test-${Date.now()}`;
await step("create a new page, edit, publish → live on the website", async () => {
  await admin.goto(BASE + "/admin/pages/new");
  await admin.fill("#title", "QA Test Page");
  await admin.fill("#slug", slug);
  await admin.click("main button[type=submit]");
  await admin.waitForURL(/\/admin\/pages\/[0-9a-f-]{36}$/, { timeout: 20000 });
  await admin.getByRole("tab", { name: "Page settings" }).click();
  await admin.fill("#page-banner-title", "QA *Published* Banner");
  if (SHOTS) await admin.screenshot({ path: path.join(SHOTS, "admin-page-editor.png"), fullPage: true });
  await admin.getByRole("button", { name: "Publish" }).click();
  await toast(admin, "Published");
  await sleep(11000); // proxy route index refreshes every 10 s
  const html = await (await fetch(`${BASE}/${slug}`)).text();
  expectTrue(html.includes("Published"), "new page content not live");
  return `/${slug} → 200`;
});

await step("disable the page → visitors get 404", async () => {
  await admin.goto(BASE + "/admin/pages?q=" + slug);
  await admin.locator("tr", { hasText: slug }).getByTitle("Disable page").click();
  await toast(admin, "Page disabled");
  await sleep(11000);
  const s = await status(`/${slug}`);
  expectTrue(s === 404, `status ${s}`);
});

await step("delete the page", async () => {
  await admin.goto(BASE + "/admin/pages?q=" + slug);
  await admin.locator("tr", { hasText: slug }).getByLabel("Delete page").click();
  await toast(admin, "Page deleted");
});

await step("edit homepage hero heading → saved draft does NOT change the live site", async () => {
  await admin.goto(BASE + "/admin/homepage");
  await admin.getByText("Hero banner", { exact: true }).click();
  const heading = admin.locator("input[id$='-title']").first();
  await heading.fill("QA DRAFT HEADING");
  await admin.getByRole("button", { name: "Save draft" }).click();
  await toast(admin, "Draft saved");
  const live = await (await fetch(BASE + "/")).text();
  expectTrue(!live.includes("QA DRAFT HEADING"), "draft leaked to live site");
});
await step("preview shows the draft", async () => {
  const id = admin.url().split("/").pop();
  const prev = await admin.context().newPage();
  await prev.goto(`${BASE}/preview/${id}`);
  await prev.getByText("QA DRAFT HEADING").first().waitFor({ timeout: 15000 });
  await prev.close();
});
await step("discard draft restores the live version", async () => {
  await Promise.all([admin.waitForEvent("load", { timeout: 20000 }), admin.getByRole("button", { name: "Discard" }).click()]);
  await admin.getByRole("button", { name: "Publish" }).waitFor();
  expectTrue((await admin.getByText("unpublished changes").count()) === 0, "draft still present");
});

await step("redirect: create /qa-old → /about (301) and it works", async () => {
  await admin.goto(BASE + "/admin/redirects/new");
  await admin.fill("#f-source_path", "/qa-old");
  await admin.fill("#f-destination", "/about");
  await admin.click("main button[type=submit]");
  await admin.waitForURL(/\/admin\/redirects$/, { timeout: 15000 });
  await sleep(11000);
  const r = await fetch(BASE + "/qa-old", { redirect: "manual" });
  expectTrue(r.status === 301 && r.headers.get("location")?.endsWith("/about"), `got ${r.status} ${r.headers.get("location")}`);
});
await step("redirect loop is rejected (/about → /qa-old)", async () => {
  await admin.goto(BASE + "/admin/redirects/new");
  await admin.fill("#f-source_path", "/about");
  await admin.fill("#f-destination", "/qa-old");
  await admin.click("main button[type=submit]");
  await admin.getByRole("alert").getByText("loop").waitFor({ timeout: 15000 });
});

await step("settings: change footer text → live site updates → revert", async () => {
  await admin.goto(BASE + "/admin/header-footer");
  const card = admin.locator("section", { has: admin.getByRole("heading", { name: "Footer" }) });
  const input = card.locator("#footer-about");
  const original = await input.inputValue();
  await input.fill("QA FOOTER ABOUT TEXT");
  await card.getByRole("button", { name: "Save" }).click();
  await toast(admin, "Footer saved");
  const html = await (await fetch(BASE + "/about")).text();
  await input.fill(original);
  await card.getByRole("button", { name: "Save" }).click();
  await toast(admin, "Footer saved");
  expectTrue(html.includes("QA FOOTER ABOUT TEXT"), "footer not updated on the live site");
});

await step("public pages still render after revalidation", async () => {
  for (const p of ["/", "/about", "/contact", "/services/seo", "/blog", "/blog/technical-seo-checklist", "/tools/url-slug-generator"]) {
    const st = await status(p);
    expectTrue(st === 200, `${p} → ${st}`);
  }
});

await step("public inquiry → appears in admin → status, note, delete", async () => {
  const visitor = await newPage();
  await visitor.goto(BASE + "/contact");
  await visitor.fill("#f-name", "QA Visitor");
  await visitor.fill("#f-email", "qa-visitor@rankvista-qa.dev");
  await visitor.fill("#f-message", "Automated end-to-end test inquiry, please ignore.");
  await visitor.click("button[type=submit]");
  await visitor.getByText("Thank you!").waitFor({ timeout: 20000 });
  const ref = await visitor.getByText("Reference:").innerText();
  await visitor.close();
  await admin.goto(BASE + "/admin/inquiries?q=qa-visitor");
  await admin.getByRole("link", { name: "QA Visitor" }).first().click();
  await admin.selectOption("#status", "contacted");
  await toast(admin, "Inquiry updated");
  await admin.getByLabel("Note").fill("QA note");
  await admin.getByRole("button", { name: "Add note" }).click();
  await toast(admin, "Note added");
  await admin.getByText("QA note").first().waitFor();
  await admin.getByRole("button", { name: "Delete" }).click();
  await admin.waitForURL(/\/admin\/inquiries$/, { timeout: 15000 });
  return ref;
});

await step("CSV export downloads", async () => {
  await admin.goto(BASE + "/admin/inquiries");
  const [dl] = await Promise.all([admin.waitForEvent("download"), admin.getByRole("link", { name: "Export CSV" }).click()]);
  expectTrue(dl.suggestedFilename().endsWith(".csv"), dl.suggestedFilename());
});

await step("media: upload image, then delete it", async () => {
  const tmp = path.join(path.dirname(credsFile), "qa-pixel.png");
  writeFileSync(tmp, pixelPng());
  await admin.goto(BASE + "/admin/media");
  await admin.locator("input[type=file]").setInputFiles(tmp);
  await toast(admin, "Uploaded qa-pixel.png");
  await admin.reload();
  await admin.locator("li", { has: admin.locator("img[src*='qa-pixel']") }).first().getByRole("button", { name: "Delete" }).click();
  await toast(admin, "Image deleted");
});

await step("offer form rejects an end date before the start date", async () => {
  await admin.goto(BASE + "/admin/offers/new");
  await admin.fill("#f-title", "QA offer");
  await admin.fill("#f-starts_at", "2027-02-10T10:00");
  await admin.fill("#f-ends_at", "2027-02-01T10:00");
  await admin.click("main button[type=submit]");
  await admin.getByRole("alert").getByText("End date must be after").waitFor({ timeout: 15000 });
});

for (const [name, url] of [["users", "/admin/users"], ["roles", "/admin/roles"], ["activity", "/admin/activity"], ["blog", "/admin/blog"], ["clients", "/admin/clients"], ["settings", "/admin/settings"], ["menus", "/admin/menus"], ["seo tools", "/admin/seo-tools"]]) {
  await step(`admin page loads: ${name}`, async () => {
    const r = await admin.goto(BASE + url);
    expectTrue(r.status() === 200 && new URL(admin.url()).pathname === url && !(await admin.getByText("Application error").count()), `status ${r.status()} at ${admin.url()}`);
  });
}
if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await admin.goto(BASE + "/admin/roles"); await admin.screenshot({ path: path.join(SHOTS, "admin-roles.png") }); }

await step("sign out ends the session", async () => {
  await admin.goto(BASE + "/admin");
  await admin.getByLabel("Sign out").click();
  await admin.waitForURL(/staff-access/, { timeout: 15000 });
  await admin.goto(BASE + "/admin");
  await admin.waitForURL(/staff-access/, { timeout: 15000 });
});

await browser.close();
console.log(results.join("\n"));
console.log(`\n${results.filter((r) => r.startsWith("PASS")).length}/${results.length} passed; browser errors: ${errors.length ? errors.slice(0, 3).join(" | ") : "none"}`);
process.exitCode = results.every((r) => r.startsWith("PASS")) ? 0 : 1;
