/**
 * Responsiveness: every public page (and key admin pages, when creds are given) at mobile / tablet / desktop.
 * Fails on horizontal overflow, page errors, or a missing <h1>. Saves screenshots for review.
 *   node --env-file=.env.local tests/e2e/responsive.mjs <baseUrl> <screenshotDir> [creds.json]
 */
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

const [BASE = "http://localhost:3100", OUT = "test-results/responsive", credsFile] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const VIEWPORTS = [["mobile", 375, 812], ["tablet", 768, 1024], ["desktop", 1440, 900]];
const PUBLIC = ["/", "/get-started?website=example.com", "/about", "/services/seo", "/packages/ppc-packages", "/contact", "/free-consultation", "/blog", "/blog/technical-seo-checklist", "/tools", "/tools/seo-score-checker", "/tools/robots-txt-generator", "/privacy-policy", "/does-not-exist"];
const ADMIN = ["/admin", "/admin/pages", "/admin/inquiries", "/admin/settings", "/admin/users", "/admin/telegram"];
const SHOT = new Set(["/", "/get-started?website=example.com", "/packages/ppc-packages", "/admin", "/admin/inquiries"]);

const browser = await chromium.launch({ channel: "msedge" });
const results = [];
const check = async (page, route, vp) => {
  const errors = [];
  page.removeAllListeners("pageerror");
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  const m = await page.evaluate(() => {
    const doc = document.documentElement;
    const wide = [...document.querySelectorAll("body *")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > doc.clientWidth + 1 && getComputedStyle(el).position !== "fixed"; })
      .slice(0, 3).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(" ").slice(0, 2).join(".")}`);
    return { overflow: doc.scrollWidth > doc.clientWidth + 1, scrollWidth: doc.scrollWidth, width: doc.clientWidth, h1: document.querySelectorAll("h1").length, wide };
  });
  const ok = !m.overflow && errors.length === 0 && (route.startsWith("/admin") || m.h1 >= 1);
  results.push(`${ok ? "PASS" : "FAIL"}  ${vp.padEnd(7)} ${route}${ok ? "" : `  → overflow=${m.overflow} (${m.scrollWidth}/${m.width}) ${m.wide.join(", ")} h1=${m.h1} errors=${errors.join(" | ")}`}`);
  if (SHOT.has(route)) await page.screenshot({ path: path.join(OUT, `${vp}${route.replace(/[/?=]/g, "_") || "_home"}.png`), fullPage: true });
};

for (const [name, w, h] of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: name === "mobile", hasTouch: name !== "desktop" });
  const page = await ctx.newPage();
  for (const r of PUBLIC) await check(page, r, name);
  if (credsFile) {
    const c = JSON.parse(readFileSync(credsFile, "utf8")).admin;
    await page.goto(BASE + "/control-panel-access");
    await page.fill("#email", c.email); await page.fill("#password", c.password); await page.click("button[type=submit]");
    await page.waitForURL(/\/admin$/, { timeout: 45000 });
    for (const r of ADMIN) await check(page, r, name);
  }
  await ctx.close();
}
await browser.close();
console.log(results.join("\n"));
console.log(`\n${results.filter((r) => r.startsWith("PASS")).length}/${results.length} pass`);
process.exitCode = results.every((r) => r.startsWith("PASS")) ? 0 : 1;
