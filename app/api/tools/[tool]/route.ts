import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { hashIp } from "@/lib/inquiries/store";
import { FetchBlockedError } from "@/lib/tools/safe-fetch";
import { brokenLinkChecker, metaTagChecker, pageSpeed, seoScoreChecker, sitemapGenerator, websiteAudit } from "@/lib/tools/runners";

export const maxDuration = 60;

const RUNNERS: Record<string, (url: string, opts: { strategy: "mobile" | "desktop" }) => Promise<Record<string, unknown>>> = {
  "meta-tag-checker": (u) => metaTagChecker(u),
  "seo-score-checker": (u) => seoScoreChecker(u),
  "website-seo-audit": (u) => websiteAudit(u),
  "broken-link-checker": (u) => brokenLinkChecker(u),
  "sitemap-generator": (u) => sitemapGenerator(u),
  "page-speed-analysis": (u, o) => pageSpeed(u, o.strategy),
};

const body = z.object({ url: z.string().trim().min(3).max(500), strategy: z.enum(["mobile", "desktop"]).default("mobile") });

/** Public, no-login SEO tool API. Rate-limited per IP per tool per day (limit set in Admin → SEO Tools). */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/tools/[tool]">) {
  const { tool } = await ctx.params;
  const run = RUNNERS[tool];
  if (!run) return NextResponse.json({ error: "Unknown tool" }, { status: 404 });

  const parsed = body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Enter a website URL, e.g. example.com" }, { status: 400 });

  const db = adminClient();
  const { data: cfg } = await db.from("seo_tools").select("is_enabled, daily_limit").eq("key", tool).maybeSingle();
  if (!cfg?.is_enabled) return NextResponse.json({ error: "This tool is currently disabled." }, { status: 403 });

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
  const ipHash = hashIp(ip);
  const since = new Date(Date.now() - 86400_000).toISOString();
  const { count } = await db.from("seo_audit_results").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).eq("tool_key", tool).gte("created_at", since);
  if ((count ?? 0) >= cfg.daily_limit) {
    return NextResponse.json({ error: `Daily limit reached for this tool (${cfg.daily_limit} checks per day). Please try again tomorrow, or contact us for a full audit.` }, { status: 429 });
  }

  const started = Date.now();
  try {
    const result = await run(parsed.data.url, { strategy: parsed.data.strategy });
    const stored = JSON.stringify(result).length > 300_000 ? { truncated: true, url: result.url, score: result.score ?? null } : result;
    await db.from("seo_audit_results").insert({
      tool_key: tool,
      input: { url: parsed.data.url, strategy: parsed.data.strategy },
      result: stored,
      score: typeof result.score === "number" ? result.score : null,
      ip_hash: ipHash,
      duration_ms: Date.now() - started,
    });
    return NextResponse.json(result, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    // Blocks raised inside the connection lookup arrive wrapped (error.cause).
    const blocked = e instanceof FetchBlockedError ? e : (e as { cause?: unknown })?.cause instanceof FetchBlockedError ? ((e as { cause: FetchBlockedError }).cause) : null;
    if (blocked && /Blocked address/.test(blocked.message)) {
      return NextResponse.json({ error: "That address points to a private network and can't be checked." }, { status: 422 });
    }
    const friendly = Boolean(blocked);
    const msg = blocked ? blocked.message : e instanceof Error ? e.message : String(e);
    if (!friendly) console.error(`[tool ${tool}]`, msg);
    const reason = friendly
      ? msg
      : /timeout|aborted/i.test(msg)
        ? "The website took too long to respond."
        : /ENOTFOUND|getaddrinfo/i.test(msg)
          ? "That domain could not be found. Check the spelling."
          : "We couldn't analyse that website. It may be blocking automated requests.";
    return NextResponse.json({ error: reason }, { status: 422 });
  }
}
