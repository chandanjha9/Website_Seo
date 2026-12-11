/**
 * E2E for: large-image upload handling, internal-link editor + highlight, and the site popup.
 *   node tests/e2e/content-features.mjs <creds.json> [baseUrl] [screenshotDir]
 */
import { chromium } from "playwright-core";
import { readFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { randomBytes } from "node:crypto";
import path from "node:path";

const [credsFile, BASE = "http://localhost:3000", SHOTS = ""] = process.argv.slice(2);
const creds = JSON.parse(readFileSync(credsFile, "utf8"));
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const results = [];
const step = async (name, fn) => {
  try {
    const note = await fn();
    results.push(`PASS  ${name}${note ? `  (${note})` : ""}`);
  } catch (e) {
    results.push(`FAIL  ${name}  → ${String(e.message).split("\n")[0].slice(0, 200)}`);
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const expectTrue = (cond, msg) => { if (!cond) throw new Error(msg); };

/** A real, decodable PNG of roughly `w*h*3*0.6` bytes (gradient + noise, so it doesn't compress away). */
function bigPng(w, h) {
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (buf) => { let c = ~0; for (const b of buf) c = crcT[(c ^ b) & 0xff] ^ (c >>> 8); return ~c >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const noise = randomBytes(w * h * 3);
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0, o = 0, n = 0; y < h; y++) {
    raw[o++] = 0;
    for (let x = 0; x < w; x++) {
      raw[o++] = ((x * 255) / w + (noise[n++] & 31)) & 255;
      raw[o++] = ((y * 255) / h + (noise[n++] & 31)) & 255;
      raw[o++] = (120 + (noise[n++] & 31)) & 255;
    }
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 6 })), chunk("IEND", Buffer.alloc(0))]);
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
const toast = (p, text) => p.getByRole("status").getByText(text, { exact: false }).first().waitFor({ timeout: 30000 });

/* ---------------- Popup (visitor) ---------------- */
const visitor = await newPage();
await step("popup: not shown to automated browsers without ?popup=preview", async () => {
  await visitor.goto(BASE + "/");
  await sleep(1500);
  expectTrue((await visitor.locator("dialog.site-popup[open]").count()) === 0, "popup opened for webdriver");
});
await step("popup: ?popup=preview opens the centred popup with the lead form", async () => {
  await visitor.goto(BASE + "/?popup=preview");
  const dlg = visitor.locator("dialog.site-popup[open]");
  await dlg.waitFor({ timeout: 15000 });
  await dlg.locator("#popup-email").waitFor();
  const box = await dlg.boundingBox();
  const vw = 1400, vh = 900;
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  expectTrue(Math.abs(cx - vw / 2) < 40 && Math.abs(cy - vh / 2) < 60, `not centred: ${Math.round(cx)},${Math.round(cy)}`);
  if (SHOTS) await visitor.screenshot({ path: path.join(SHOTS, "popup.png") });
  return `${Math.round(box.width)}×${Math.round(box.height)}`;
});
await step("popup: Escape closes it", async () => {
  await visitor.keyboard.press("Escape");
  await visitor.locator("dialog.site-popup[open]").waitFor({ state: "detached", timeout: 5000 });
});
await step("popup: close button works on mobile", async () => {
  const m = await (await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true })).newPage();
  await m.goto(BASE + "/?popup=preview");
  const dlg = m.locator("dialog.site-popup[open]");
  await dlg.waitFor({ timeout: 15000 });
  const box = await dlg.boundingBox();
  expectTrue(box.width <= 390 && box.height <= 780, `overflows: ${box.width}×${box.height}`);
  if (SHOTS) await m.screenshot({ path: path.join(SHOTS, "popup-mobile.png") });
  await m.getByRole("button", { name: "Close popup" }).click();
  await dlg.waitFor({ state: "detached", timeout: 5000 });
  await m.close();
});

/* ---------------- Admin ---------------- */
const admin = await newPage();
await step("super admin signs in", async () => {
  await admin.goto(BASE + "/control-panel-access", { waitUntil: "networkidle" });
  await admin.fill("#email", creds.admin.email);
  await admin.fill("#password", creds.admin.password);
  await admin.click("button[type=submit]");
  await admin.waitForURL(/\/admin$/, { timeout: 45000 });
});

await step("popup admin page loads and saves", async () => {
  await admin.goto(BASE + "/admin/popup");
  await admin.getByRole("heading", { name: "Website popup" }).first().waitFor({ timeout: 15000 });
  const delay = admin.locator("#popup-delaySeconds");
  const original = await delay.inputValue();
  await delay.fill(String(Number(original) + 1));
  await admin.locator("main").getByRole("button", { name: "Save" }).click();
  await toast(admin, "Website popup saved");
  await delay.fill(original);
  await admin.locator("main").getByRole("button", { name: "Save" }).click();
  await toast(admin, "Website popup saved");
});

await step("media: a 30 MB file is refused with a clear message (page keeps working)", async () => {
  await admin.goto(BASE + "/admin/media");
  await admin.locator("input[type=file]").setInputFiles({ name: "huge.png", mimeType: "image/png", buffer: Buffer.alloc(30 * 1024 * 1024, 1) });
  await toast(admin, "Maximum allowed is 5 MB");
  await admin.getByRole("heading", { name: "Media Library" }).waitFor();
});

await step("media: a large photo (>5 MB) is optimised automatically and uploaded", async () => {
  const png = bigPng(2800, 1900);
  expectTrue(png.length > 5 * 1024 * 1024, `test image only ${(png.length / 1048576).toFixed(1)} MB`);
  await admin.goto(BASE + "/admin/media");
  await admin.locator("input[type=file]").setInputFiles({ name: "qa-large-photo.png", mimeType: "image/png", buffer: png });
  await toast(admin, "Uploaded qa-large-photo.png");
  const msg = await admin.getByRole("status").innerText();
  await admin.reload();
  const card = admin.locator("li", { has: admin.locator("img[alt='qa large photo']") }).first();
  await card.waitFor({ timeout: 15000 });
  const meta = await card.locator("p").first().innerText();
  await card.getByRole("button", { name: "Delete" }).click();
  await toast(admin, "Image deleted");
  return `${(png.length / 1048576).toFixed(1)} MB → ${meta.split("·").slice(0, 2).join("·").trim()} · ${msg.match(/Optimised[^\n]*/)?.[0] ?? ""}`;
});

const slug = `qa-links-${Date.now()}`;
await step("interlinks: add internal links with the editor, publish, links are highlighted", async () => {
  await admin.goto(BASE + "/admin/pages/new");
  await admin.fill("#title", "QA Interlink Page");
  await admin.fill("#slug", slug);
  await admin.click("main button[type=submit]");
  await admin.waitForURL(/\/admin\/pages\/[0-9a-f-]{36}$/, { timeout: 20000 });

  // Rich text section: select a word, pick a page from the Internal link picker
  await admin.getByRole("button", { name: "Add section" }).click();
  await admin.getByRole("button", { name: "Text block (rich text + image)", exact: true }).last().click();
  const html = admin.locator("textarea[id$='-html']").last();
  await html.fill("<p>Learn about our agency on the about page.</p>");
  await html.evaluate((el) => { const i = el.value.indexOf("about page"); el.focus(); el.setSelectionRange(i, i + "about page".length); });
  await admin.getByRole("button", { name: "Internal link" }).last().click();
  await admin.getByLabel("Search pages").fill("about");
  await admin.locator("button", { hasText: "/about" }).first().click();
  const v = await html.inputValue();
  expectTrue(v.includes('<a href="/about">about page</a>'), `editor value: ${v}`);

  // Call-to-action band: plain text with [text](/url)
  await admin.getByRole("button", { name: "Add section" }).click();
  await admin.getByRole("button", { name: "Call-to-action band", exact: true }).last().click();
  await admin.locator("input[id$='-title']").last().fill("QA CTA");
  await admin.locator("textarea[id$='-text']").last().fill("Compare our [SEO packages](/packages/seo-packages) today.");

  if (SHOTS) await admin.screenshot({ path: path.join(SHOTS, "interlink-editor.png"), fullPage: true });
  await admin.getByRole("button", { name: "Publish" }).click();
  await toast(admin, "Published");
  await sleep(11000); // proxy route index refreshes every 10 s

  const pub = await newPage();
  await pub.goto(`${BASE}/${slug}`);
  const rich = pub.locator(".prose-cms a[href='/about']");
  await rich.waitFor({ timeout: 15000 });
  const plain = pub.locator("a.internal-link[href='/packages/seo-packages']");
  await plain.waitFor({ timeout: 15000 });
  const style = await rich.evaluate((a) => { const s = getComputedStyle(a); return { w: s.fontWeight, bg: s.backgroundImage, sh: s.boxShadow }; });
  expectTrue(Number(style.w) >= 600 && style.bg.includes("gradient") && style.sh !== "none", `not highlighted: ${JSON.stringify(style)}`);
  if (SHOTS) {
    await rich.scrollIntoViewIfNeeded();
    await pub.screenshot({ path: path.join(SHOTS, "interlink-public.png"), fullPage: true });
  }
  await pub.close();
});
await step("cleanup: delete the QA page", async () => {
  await admin.goto(BASE + "/admin/pages?q=" + slug);
  await admin.locator("tr", { hasText: slug }).getByLabel("Delete page").click();
  await toast(admin, "Page deleted");
});

await browser.close();
const relevant = errors.filter((e) => !/hydrat/i.test(e));
results.push(relevant.length ? `FAIL  no browser errors  → ${relevant.slice(0, 3).join(" | ")}` : "PASS  no browser errors");
console.log(results.join("\n"));
process.exitCode = results.every((r) => r.startsWith("PASS")) ? 0 : 1;
