/**
 * Time-based content without any admin action: an offer that STARTS, an offer that EXPIRES and a
 * blog post that is SCHEDULED, all ~70 s in the future. Polls the public site until each flips.
 *   node --env-file=.env.local tests/e2e/scheduling.mjs [baseUrl]
 */
import { createClient } from "@supabase/supabase-js";

const BASE = process.argv[2] ?? "http://localhost:3100";
const svc = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const tag = Date.now();
const at = (s) => new Date(Date.now() + s * 1000).toISOString();
const flipAt = Date.now() + 70_000;
const START = `QA Starting Offer ${tag}`, END = `QA Expiring Offer ${tag}`, slug = `qa-scheduled-post-${tag}`;

const { data: o1 } = await svc.from("offers").insert({ title: START, description: "qa", starts_at: at(70), ends_at: at(86400), is_active: true, placement: "homepage_section", priority: 1 }).select("id").single();
const { data: o2 } = await svc.from("offers").insert({ title: END, description: "qa", starts_at: at(-3600), ends_at: at(70), is_active: true, placement: "homepage_section", priority: 1 }).select("id").single();
const { data: b } = await svc.from("blogs").insert({ title: `QA Scheduled Post ${tag}`, slug, excerpt: "qa", content_html: "<p>Scheduled QA post.</p>", status: "scheduled", published_at: at(70), author_name: "QA" }).select("id").single();

const html = async (p) => (await fetch(BASE + p, { headers: { "cache-control": "no-cache" } })).text();
const state = async () => {
  const home = await html("/");
  const blog = await html("/blog");
  const post = await fetch(`${BASE}/blog/${slug}`, { redirect: "manual" });
  return { starting: home.includes(START), expiring: home.includes(END), inList: blog.includes(slug), postStatus: post.status };
};
const results = [];
try {
  // Data-level check: RLS hides not-yet-started offers and future posts from the public key.
  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: vis } = await anon.from("offers").select("title").in("id", [o1.id, o2.id]);
  results.push(`${vis.length === 1 && vis[0].title === END ? "PASS" : "FAIL"}  RLS: only the running offer is readable before start (${vis.map((x) => x.title).join(", ")})`);
  const { data: fut } = await anon.from("blogs").select("id").eq("id", b.id);
  results.push(`${fut.length === 0 ? "PASS" : "FAIL"}  RLS: scheduled post is not readable before its time`);

  const before = await state();
  // Rows are inserted straight into the DB (bypassing the admin's cache invalidation), so an already-cached
  // homepage may not list the running offer yet — only what the data layer guarantees is asserted here.
  results.push(`${!before.starting && !before.inList && before.postStatus === 404 ? "PASS" : "FAIL"}  before: future offer hidden, scheduled post hidden (404) ${JSON.stringify(before)}`);

  let after = before;
  const deadline = flipAt + 6 * 60_000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 20_000));
    if (Date.now() < flipAt) continue;
    after = await state();
    process.stdout.write(`  t+${Math.round((Date.now() - flipAt) / 1000)}s ${JSON.stringify(after)}\n`);
    if (after.starting && !after.expiring && after.inList && after.postStatus === 200) break;
  }
  const secs = Math.round((Date.now() - flipAt) / 1000);
  results.push(`${after.starting ? "PASS" : "FAIL"}  offer appeared automatically after its start time (≤${secs}s)`);
  results.push(`${!after.expiring ? "PASS" : "FAIL"}  offer disappeared automatically after expiry (≤${secs}s)`);
  results.push(`${after.inList && after.postStatus === 200 ? "PASS" : "FAIL"}  scheduled post went live on /blog and its URL (≤${secs}s)`);
} finally {
  await svc.from("offers").delete().in("id", [o1.id, o2.id]);
  await svc.from("blogs").delete().eq("id", b.id);
}
console.log(results.join("\n"));
process.exitCode = results.every((r) => r.startsWith("PASS")) ? 0 : 1;
