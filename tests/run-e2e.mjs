/**
 * Runs all browser/E2E suites against a running server, with temporary QA accounts that are
 * always deleted afterwards.
 *   npm run build && npm start            (in another terminal; or any deployed URL)
 *   npm run test:e2e                      (E2E_BASE_URL defaults to http://localhost:3000)
 *   npm run test:e2e -- --slow            (also runs the ~2-minute scheduling test)
 *
 * Supabase Auth rate-limits sign-ins per IP (default ≈30 per 5 min). The suites sign in many times,
 * so they run one after another with a short pause between them.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import os from "node:os";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const slow = process.argv.includes("--slow");
const tmp = path.join(os.tmpdir(), `qa-${Date.now()}`);
mkdirSync(tmp, { recursive: true });
const creds = path.join(tmp, "creds.json");
const env = { ...process.env };
const run = (label, args) => {
  console.log(`\n━━━━ ${label} ━━━━`);
  const r = spawnSync(process.execPath, args, { stdio: "inherit", env });
  return { label, ok: r.status === 0 };
};
const pause = (s) => { console.log(`(pausing ${s}s to stay under the Supabase sign-in rate limit)`); spawnSync(process.execPath, ["-e", `setTimeout(()=>{}, ${s * 1000})`]); };

try {
  await fetch(BASE).catch(() => { throw new Error(`No server at ${BASE}. Start it first (npm run build && npm start) or set E2E_BASE_URL.`); });
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

const results = [];
const create = run("create QA accounts", ["tests/e2e/qa-users.mjs", "create", creds]);
if (!create.ok) process.exit(1);
try {
  results.push(run("admin flow", ["tests/e2e/admin-flow.mjs", creds, BASE, path.join(tmp, "shots")]));
  pause(45);
  results.push(run("phase 6: telegram, tools, backup", ["tests/e2e/phase6-flow.mjs", creds, BASE]));
  results.push(run("inquiry delivery + hero URL box", ["tests/e2e/inquiry-debug.mjs", BASE]));
  pause(45);
  results.push(run("image limits, interlinks, popup", ["tests/e2e/content-features.mjs", creds, BASE, path.join(tmp, "features")]));
  pause(30);
  results.push(run("responsive (public + admin)", ["tests/e2e/responsive.mjs", BASE, path.join(tmp, "responsive"), creds]));
  pause(60);
  results.push(run("role routes (all roles)", ["tests/e2e/role-routes.mjs", BASE]));
  if (slow) results.push(run("scheduling (offers / scheduled posts)", ["tests/e2e/scheduling.mjs", BASE]));
} finally {
  run("delete QA accounts + test data", ["tests/e2e/qa-users.mjs", "delete", creds]);
}
console.log("\n════ SUMMARY ════");
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.label}`);
console.log(`Screenshots: ${tmp}`);
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
