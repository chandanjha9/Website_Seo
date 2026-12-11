"use client";

import { useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CircleX, ExternalLink, Loader2, Search } from "lucide-react";
import { CopyButton, DownloadButton, Panel } from "./shared";
import { cn } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */
type R = Record<string, any>;

function useTool(tool: string) {
  const [data, setData] = useState<R | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const run = async (body: R) => {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch(`/api/tools/${tool}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) setError(json.error ?? "Something went wrong.");
      else setData(json);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  };
  return { data, error, loading, run };
}

function UrlForm({ onRun, loading, hint, extra }: { onRun: (url: string) => void; loading: boolean; hint?: string; extra?: ReactNode }) {
  const [url, setUrl] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (url.trim()) onRun(url.trim()); }} className="rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)]">
      <label htmlFor="tool-url" className="label">Website URL</label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input id="tool-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="example.com or https://example.com/page" className="input flex-1" inputMode="url" autoComplete="url" required />
        {extra}
        <button type="submit" disabled={loading} className="btn-fx inline-flex items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,var(--color-accent),var(--color-accent-hover))] px-6 py-3 font-semibold text-white shadow-[0_10px_24px_-10px_var(--color-accent)] disabled:opacity-60">
          {loading ? <Loader2 className="size-5 animate-spin" /> : <Search className="size-5" />} {loading ? "Analysing…" : "Analyse"}
        </button>
      </div>
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
    </form>
  );
}

const ErrorBox = ({ msg }: { msg: string }) => (
  <p role="alert" className="mt-5 flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> {msg}</p>
);

function ScoreRing({ score, label = "Score" }: { score: number; label?: string }) {
  const color = score >= 80 ? "var(--color-success)" : score >= 50 ? "var(--color-secondary)" : "#dc2626";
  return (
    <div className="relative grid size-32 place-items-center rounded-full" style={{ background: `conic-gradient(${color} ${score * 3.6}deg, var(--color-line) 0)` }} role="img" aria-label={`${label}: ${score} out of 100`}>
      <div className="grid size-24 place-items-center rounded-full bg-white text-center">
        <span><span className="block font-mono text-3xl font-medium text-ink">{score}</span><span className="text-xs text-muted">{label}</span></span>
      </div>
    </div>
  );
}

const StatusIcon = ({ s }: { s: string }) =>
  s === "pass" ? <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="Pass" /> : s === "warn" ? <AlertTriangle className="size-5 shrink-0 text-secondary" aria-label="Warning" /> : <CircleX className="size-5 shrink-0 text-red-600" aria-label="Fail" />;

const Loading = ({ text }: { text: string }) => (
  <div className="mt-6 flex items-center justify-center gap-3 rounded-[var(--radius-card)] border border-dashed border-line bg-white p-10 text-muted"><Loader2 className="size-5 animate-spin text-primary" /> {text}</div>
);

/* ---------------- Meta Tag Checker ---------------- */
export function MetaTagCheckerTool() {
  const t = useTool("meta-tag-checker");
  const d = t.data;
  const row = (k: string, v: ReactNode) => (
    <tr className="border-t border-line align-top"><th scope="row" className="w-44 p-3 text-left text-sm font-medium text-ink">{k}</th><td className="break-words p-3 text-sm">{v || <span className="text-red-600">Missing</span>}</td></tr>
  );
  return (
    <div>
      <UrlForm onRun={(url) => t.run({ url })} loading={t.loading} />
      {t.error && <ErrorBox msg={t.error} />}
      {t.loading && <Loading text="Fetching page and reading its meta tags…" />}
      {d && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
          <Panel className="p-0">
            <table className="w-full"><tbody>
              {row("Final URL", <a href={d.url} target="_blank" rel="noopener noreferrer nofollow" className="text-primary-dark underline">{d.url}</a>)}
              {row("Title", d.title && <>{d.title} <span className="text-xs text-muted">({d.title.length} chars)</span></>)}
              {row("Meta description", d.description && <>{d.description} <span className="text-xs text-muted">({d.description.length} chars)</span></>)}
              {row("H1", d.h1?.join(" · "))}
              {row("Canonical", d.canonical)}
              {row("Robots", d.robots)}
              {row("Viewport", d.viewport)}
              {row("Language", d.lang)}
              {row("og:title", d.og?.title)}
              {row("og:description", d.og?.description)}
              {row("og:image", d.og?.image)}
              {row("twitter:card", d.twitter?.card)}
              {d.hreflang?.length > 0 && row("hreflang", d.hreflang.map((h: R) => `${h.lang} → ${h.href}`).join(", "))}
            </tbody></table>
          </Panel>
          <div className="space-y-6">
            <Panel>
              <h3 className="mb-3 text-lg">Recommendations</h3>
              {d.tips.length === 0 ? <p className="flex items-center gap-2 text-success"><CheckCircle2 className="size-5" /> Meta tags look good!</p> : (
                <ul className="space-y-2 text-sm">{d.tips.map((tip: string) => <li key={tip} className="flex gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-secondary" />{tip}</li>)}</ul>
              )}
            </Panel>
            <Panel>
              <h3 className="mb-3 text-lg">All meta tags ({d.metaTags.length})</h3>
              <ul className="max-h-72 space-y-1 overflow-auto font-mono text-xs">{d.metaTags.map((m: R, i: number) => <li key={i}><span className="text-primary-dark">{m.name}</span>: {m.content}</li>)}</ul>
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- SEO Score Checker ---------------- */
export function SeoScoreTool() {
  const t = useTool("seo-score-checker");
  const d = t.data;
  const groups = d ? [...new Set((d.checks as R[]).map((c) => c.group))] : [];
  return (
    <div>
      <UrlForm onRun={(url) => t.run({ url })} loading={t.loading} hint="Runs 23 on-page checks: meta, content, technical, social and performance." />
      {t.error && <ErrorBox msg={t.error} />}
      {t.loading && <Loading text="Analysing the page (usually 5–15 seconds)…" />}
      {d && (
        <div className="mt-6 space-y-6">
          <Panel className="flex flex-col items-center gap-6 sm:flex-row">
            <ScoreRing score={d.score} label="SEO score" />
            <div className="flex-1">
              <p className="break-all text-sm text-muted">{d.url}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-sm">
                {[["Passed", (d.checks as R[]).filter((c) => c.status === "pass").length, "text-success"], ["Warnings", (d.checks as R[]).filter((c) => c.status === "warn").length, "text-[#9a6500]"], ["Failed", (d.checks as R[]).filter((c) => c.status === "fail").length, "text-red-600"]].map(([l, v, cls]) => (
                  <span key={l as string}><b className={cn("font-mono text-xl", cls as string)}>{v}</b> {l}</span>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">{d.summary.words} words · {d.summary.images} images · {d.summary.links} links · {d.summary.kb} KB · {d.summary.timeMs} ms</p>
            </div>
          </Panel>
          {groups.map((g) => (
            <Panel key={g} className="p-0">
              <h3 className="border-b border-line px-5 py-3 text-base">{g}</h3>
              <ul className="divide-y divide-line">
                {(d.checks as R[]).filter((c) => c.group === g).sort((a, b) => ["fail", "warn", "pass"].indexOf(a.status) - ["fail", "warn", "pass"].indexOf(b.status)).map((c) => (
                  <li key={c.id} className="flex gap-3 px-5 py-3"><StatusIcon s={c.status} /><span><span className="block text-sm font-medium text-ink">{c.label}</span><span className="block break-words text-sm text-muted">{c.detail}</span></span></li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- Website SEO Audit ---------------- */
export function SiteAuditTool() {
  const t = useTool("website-seo-audit");
  const d = t.data;
  const sev = { high: "bg-red-50 text-red-700", medium: "bg-amber-50 text-amber-800", low: "bg-slate-100 text-slate-600" } as Record<string, string>;
  return (
    <div>
      <UrlForm onRun={(url) => t.run({ url })} loading={t.loading} hint="Crawls up to 15 pages of your site and finds common SEO problems. Takes up to a minute." />
      {t.error && <ErrorBox msg={t.error} />}
      {t.loading && <Loading text="Crawling your website… this can take up to a minute." />}
      {d && (
        <div className="mt-6 space-y-6">
          <Panel className="flex flex-col items-center gap-6 sm:flex-row">
            <ScoreRing score={d.score} label="Site health" />
            <div>
              <p className="break-all text-sm text-muted">{d.url}</p>
              <p className="mt-2 text-sm"><b>{d.crawled}</b> pages crawled · <b>{d.issues.length}</b> issue types found{d.timedOut && " · stopped early (time limit)"}</p>
            </div>
          </Panel>
          <Panel className="p-0">
            <h3 className="border-b border-line px-5 py-3 text-base">Issues</h3>
            {d.issues.length === 0 ? <p className="p-5 text-success">No issues found on the crawled pages. 🎉</p> : (
              <ul className="divide-y divide-line">
                {d.issues.map((i: R) => (
                  <li key={i.issue} className="px-5 py-3">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink"><span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold uppercase", sev[i.severity])}>{i.severity}</span>{i.issue} <span className="text-muted">({i.urls.length})</span></p>
                    <ul className="mt-1 space-y-0.5 text-xs text-muted">{i.urls.map((u: string) => <li key={u} className="break-all">{u}</li>)}</ul>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel className="overflow-x-auto p-0">
            <table className="w-full min-w-[600px] text-sm">
              <thead><tr className="text-left text-xs uppercase text-muted"><th className="p-3 pl-5">Page</th><th className="p-3">Status</th><th className="p-3">Words</th><th className="p-3 pr-5">Time</th></tr></thead>
              <tbody>{d.pages.map((p: R) => (
                <tr key={p.url} className="border-t border-line"><td className="max-w-md truncate p-3 pl-5"><span className="block truncate font-medium text-ink">{p.title || "(no title)"}</span><span className="block truncate text-xs text-muted">{p.url}</span></td><td className={cn("p-3", p.status >= 400 || p.status === 0 ? "text-red-600" : "")}>{p.status || "error"}</td><td className="p-3">{p.words}</td><td className="p-3 pr-5">{p.timeMs} ms</td></tr>
              ))}</tbody>
            </table>
          </Panel>
        </div>
      )}
    </div>
  );
}

/* ---------------- Broken Link Checker ---------------- */
export function BrokenLinkTool() {
  const t = useTool("broken-link-checker");
  const d = t.data;
  return (
    <div>
      <UrlForm onRun={(url) => t.run({ url })} loading={t.loading} hint="Scans up to 8 pages and checks up to 150 links (internal and external)." />
      {t.error && <ErrorBox msg={t.error} />}
      {t.loading && <Loading text="Crawling pages and checking every link…" />}
      {d && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[["Pages scanned", d.pagesCrawled], ["Links found", d.linksFound], ["Links checked", d.linksChecked], ["Broken", d.brokenCount]].map(([l, v]) => (
              <Panel key={l as string} className="p-4 text-center"><p className={cn("font-mono text-2xl font-medium", l === "Broken" && (v as number) > 0 ? "text-red-600" : "text-primary-dark")}>{v}</p><p className="text-xs text-muted">{l}</p></Panel>
            ))}
          </div>
          {d.notChecked > 0 && <p className="text-xs text-muted">{d.notChecked} additional links were found but not checked (limit 150 per scan).</p>}
          <Panel className="p-0">
            <h3 className="border-b border-line px-5 py-3 text-base">Broken links</h3>
            {d.broken.length === 0 ? <p className="flex items-center gap-2 p-5 text-success"><CheckCircle2 className="size-5" /> No broken links found.</p> : (
              <ul className="divide-y divide-line">
                {d.broken.map((b: R) => (
                  <li key={b.href} className="px-5 py-3 text-sm">
                    <p className="flex flex-wrap items-center gap-2"><span className="rounded bg-red-50 px-2 py-0.5 font-mono text-xs text-red-700">{b.status || b.error}</span><a href={b.href} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-ink hover:underline">{b.href} <ExternalLink className="inline size-3" /></a></p>
                    <p className="mt-1 text-xs text-muted">Found on: {b.foundOn.join(", ")}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}

/* ---------------- Sitemap Generator ---------------- */
export function SitemapGeneratorTool() {
  const t = useTool("sitemap-generator");
  const d = t.data;
  return (
    <div>
      <UrlForm onRun={(url) => t.run({ url })} loading={t.loading} hint="Crawls up to 100 pages. Skips noindex pages and pages that canonicalise elsewhere." />
      {t.error && <ErrorBox msg={t.error} />}
      {t.loading && <Loading text="Discovering pages on your website…" />}
      {d && (
        <Panel className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm"><b>{d.included}</b> URLs included · {d.excluded} excluded · {d.crawled} crawled{d.timedOut && " (stopped at time limit)"}</p>
            <div className="flex gap-2"><CopyButton text={d.xml} /><DownloadButton text={d.xml} filename="sitemap.xml" mime="application/xml" /></div>
          </div>
          <pre className="max-h-[480px] overflow-auto rounded-lg bg-dark p-4 font-mono text-[0.78rem] text-white/90">{d.xml}</pre>
          <p className="mt-3 text-xs text-muted">Upload as /sitemap.xml at your site root and submit it in Google Search Console.</p>
        </Panel>
      )}
    </div>
  );
}

/* ---------------- Page Speed ---------------- */
export function PageSpeedTool() {
  const t = useTool("page-speed-analysis");
  const [strategy, setStrategy] = useState<"mobile" | "desktop">("mobile");
  const d = t.data;
  const color = (s: number | null) => (s == null ? "" : s >= 0.9 ? "text-success" : s >= 0.5 ? "text-[#9a6500]" : "text-red-600");
  const fieldLabel: Record<string, string> = { FAST: "Good", AVERAGE: "Needs improvement", SLOW: "Poor" };
  return (
    <div>
      <UrlForm
        onRun={(url) => t.run({ url, strategy })}
        loading={t.loading}
        hint="Powered by Google PageSpeed Insights. A test takes 20–40 seconds."
        extra={
          <select aria-label="Device" value={strategy} onChange={(e) => setStrategy(e.target.value as "mobile" | "desktop")} className="input sm:w-36">
            <option value="mobile">Mobile</option><option value="desktop">Desktop</option>
          </select>
        }
      />
      {t.error && <ErrorBox msg={t.error} />}
      {t.loading && <Loading text="Google is testing your page (20–40 seconds)…" />}
      {d && (
        <div className="mt-6 space-y-6">
          <Panel className="flex flex-col items-center gap-6 sm:flex-row">
            {d.score != null && <ScoreRing score={d.score} label="Performance" />}
            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-5">
              {Object.entries(d.lab as R).map(([k, m]: [string, R]) => (
                <div key={k} className="rounded-lg bg-surface p-3 text-center"><p className={cn("font-mono text-lg font-medium", color(m.score))}>{m.value}</p><p className="text-xs text-muted">{k}</p></div>
              ))}
            </div>
          </Panel>
          {Object.values(d.field as R).some(Boolean) && (
            <Panel>
              <h3 className="mb-3 text-base">Real-user data (Chrome UX Report)</h3>
              <div className="flex flex-wrap gap-4 text-sm">{Object.entries(d.field as R).map(([k, v]) => v && <span key={k}><b>{k}:</b> {fieldLabel[v as string] ?? v}</span>)}</div>
            </Panel>
          )}
          <Panel className="p-0">
            <h3 className="border-b border-line px-5 py-3 text-base">Top opportunities</h3>
            {d.opportunities.length === 0 ? <p className="p-5 text-sm text-muted">No major opportunities reported.</p> : (
              <ul className="divide-y divide-line">{d.opportunities.map((o: R) => <li key={o.title} className="flex justify-between gap-4 px-5 py-3 text-sm"><span>{o.title}</span><span className="shrink-0 font-mono text-[#9a6500]">−{(o.savingsMs / 1000).toFixed(1)} s</span></li>)}</ul>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
