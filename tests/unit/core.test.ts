import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePath, isValidDestination, validateRedirect } from "../../lib/routing/redirects";
import { normalizeWhatsappNumber, whatsappLink, escapeHtml } from "../../lib/utils";
import { isPrivateIp, normalizeInputUrl, FetchBlockedError } from "../../lib/tools/safe-fetch";
import { cleanHtml, cleanSectionData } from "../../lib/admin/sanitize";
import { inquirySchema } from "../../lib/inquiries/schema";
import { formatInquiry } from "../../lib/notifications/telegram";
import { normalizeSectionData, denormalizeSectionData } from "../../lib/admin/section-schemas";
import { slugify } from "../../lib/tools/slug";
import { isStaticRoutePath } from "../../lib/routing/route-index";

const R = (id: string, sourcePath: string, destination: string, isEnabled = true) => ({ id, sourcePath, destination, statusCode: 301 as const, isEnabled });

test("normalizePath: case, slashes, query, absolute URLs", () => {
  assert.equal(normalizePath("/Old-Page/"), "/old-page");
  assert.equal(normalizePath("old//page?x=1#a"), "/old/page");
  assert.equal(normalizePath("https://site.com/A/B/"), "/a/b");
  assert.equal(normalizePath("/"), "/");
});

test("isValidDestination", () => {
  assert.ok(isValidDestination("/services/seo"));
  assert.ok(isValidDestination("https://example.com/x"));
  assert.ok(!isValidDestination("//evil.com"));
  assert.ok(!isValidDestination("javascript:alert(1)"));
  assert.ok(!isValidDestination("ftp://x.com"));
});

test("validateRedirect blocks self, home, duplicates, loops and long chains", () => {
  const existing = [R("1", "/a", "/b"), R("2", "/b", "/c")];
  assert.match(validateRedirect({ id: "n", sourcePath: "/x", destination: "/x" }, existing)!, /itself/);
  assert.match(validateRedirect({ id: "n", sourcePath: "/", destination: "/x" }, existing)!, /homepage/);
  assert.match(validateRedirect({ id: "n", sourcePath: "/A/", destination: "/z" }, existing)!, /already exists/);
  assert.match(validateRedirect({ id: "n", sourcePath: "/c", destination: "/a" }, existing)!, /loop/);
  assert.equal(validateRedirect({ id: "n", sourcePath: "/d", destination: "/a" }, existing), null);
  assert.equal(validateRedirect({ id: "n", sourcePath: "/e", destination: "https://other.com/" }, existing), null);
  const chain = Array.from({ length: 12 }, (_, i) => R(String(i), `/p${i}`, `/p${i + 1}`));
  assert.match(validateRedirect({ id: "n", sourcePath: "/start", destination: "/p0" }, chain)!, /too long/);
  // disabled rules don't participate in loops
  assert.equal(validateRedirect({ id: "n", sourcePath: "/c", destination: "/a" }, [R("1", "/a", "/b", false), R("2", "/b", "/c")]), null);
});

test("WhatsApp numbers and encoded links with per-page overrides", () => {
  assert.equal(normalizeWhatsappNumber("+91 98765-43210"), "919876543210");
  assert.equal(normalizeWhatsappNumber("123"), null);
  const wa = { enabled: true, number: "919876543210", defaultMessage: "Hi & hello? ✓", showFloatingButton: true, pageOverrides: [{ path: "/ppc", number: "911234567890", message: "PPC please" }] };
  assert.equal(whatsappLink(wa), "https://wa.me/919876543210?text=Hi%20%26%20hello%3F%20%E2%9C%93");
  assert.equal(whatsappLink(wa, { path: "/ppc" }), "https://wa.me/911234567890?text=PPC%20please");
  assert.equal(whatsappLink({ ...wa, enabled: false }), null);
  assert.equal(whatsappLink({ ...wa, number: "abc" }), null);
});

test("SSRF: private / reserved IPs are detected", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.0.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) {
    assert.ok(isPrivateIp(ip), `${ip} should be private`);
  }
  for (const ip of ["8.8.8.8", "93.184.215.14", "172.32.0.1", "2606:4700::1111"]) assert.ok(!isPrivateIp(ip), `${ip} should be public`);
});

test("SSRF: URL normalisation rejects unsafe inputs", () => {
  assert.equal(normalizeInputUrl("example.com").toString(), "https://example.com/");
  for (const bad of ["http://127.0.0.1", "http://[::1]/", "http://localhost", "http://intranet", "https://example.com:8443", "http://user:pw@example.com", "ftp://example.com", "http://printer.local"]) {
    assert.throws(() => normalizeInputUrl(bad), FetchBlockedError, bad);
  }
});

test("HTML sanitiser removes scripts, handlers and javascript: URLs", () => {
  const dirty = `<p onclick="x()">Hi<script>alert(1)</script></p><img src="https://a.com/i.png" onerror="alert(1)"><a href="javascript:alert(1)">x</a><a href="https://ok.com" target="_blank">ok</a><iframe src="https://evil"></iframe><h2 style="color:red">T</h2>`;
  const out = cleanHtml(dirty);
  assert.ok(!/script|onclick|onerror|javascript:|iframe|style=/i.test(out), out);
  assert.match(out, /<a href="https:\/\/ok.com" target="_blank" rel="noopener noreferrer">ok<\/a>/);
  assert.match(out, /<h2>T<\/h2>/);
  const nested = cleanSectionData({ title: "<b>keep</b>", items: [{ html: "<img src=x onerror=alert(1)>" }] });
  assert.equal(nested.title, "<b>keep</b>"); // only `html` fields are rich text
  assert.ok(!/onerror/.test(nested.items[0].html));
});

test("inquiry validation", () => {
  const ok = { name: "Asha", email: "asha@example.com", phone: "+91 98765 43210", website: "example.com", service: "SEO", message: "Need help with SEO please" };
  assert.ok(inquirySchema.safeParse(ok).success);
  assert.ok(!inquirySchema.safeParse({ ...ok, email: "nope" }).success);
  assert.ok(!inquirySchema.safeParse({ ...ok, message: "short" }).success);
  assert.ok(!inquirySchema.safeParse({ ...ok, phone: "<script>" }).success);
  assert.ok(!inquirySchema.safeParse({ ...ok, name: "A" }).success);
});

test("Telegram message escapes HTML from visitor input", () => {
  const msg = formatInquiry({ number: 7, name: "<b>Eve</b>", email: "e@x.com", message: "a < b & c > d", created_at: "2026-12-10T10:00:00Z" });
  assert.ok(msg.includes("&lt;b&gt;Eve&lt;/b&gt;") && msg.includes("a &lt; b &amp; c &gt; d"));
  assert.ok(!msg.includes("<b>Eve</b>"));
  assert.equal(escapeHtml(`<"'&>`), "&lt;&quot;&#39;&amp;&gt;");
});

test("section editor normalisation round-trips pricing table values", () => {
  const data = { rows: [{ feature: "X", values: [true, false, "3 posts"] }], columns: 3 };
  const edit = denormalizeSectionData("pricing_table", data);
  assert.deepEqual((edit.rows as { values: unknown[] }[])[0].values, ["yes", "no", "3 posts"]);
  assert.deepEqual(normalizeSectionData("pricing_table", edit), data);
  assert.equal(normalizeSectionData("card_grid", { columns: "4" }).columns, 4);
});

test("slug generator", () => {
  assert.equal(slugify("10 Best SEO Tips for Small Businesses in 2026!", { removeStop: true, maxLength: 60, separator: "-" }), "10-best-seo-tips-small-businesses-2026");
  assert.equal(slugify("Café & Bakery", { removeStop: false, maxLength: 60, separator: "_" }), "cafe_and_bakery");
  assert.ok(slugify("a".repeat(30) + " " + "b".repeat(40), { removeStop: false, maxLength: 50, separator: "-" }).length <= 50);
});

test("admin search input is stripped of PostgREST/LIKE control characters", async () => {
  const { safeSearch } = await import("../../lib/admin/search");
  assert.equal(safeSearch(String.raw`a%b,c(d)"e\f*g:h_i`), "abcdefghi");
  assert.equal(safeSearch(42), "");
  assert.equal(safeSearch("x".repeat(500)).length, 100);
});

test("isStaticRoutePath allows static assets/verification files and excludes unknown .html/.xml paths", () => {
  for (const ok of ["/google9ad528f694e29928.html", "/images/logo.png", "/api/health"]) {
    assert.ok(isStaticRoutePath(ok), ok);
  }
  for (const bad of ["/non-existent.html", "/blog_sitemap.xml", "/wp-login.php", "/about"]) {
    assert.ok(!isStaticRoutePath(bad), bad);
  }
});
