"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { CopyButton, DownloadButton, Panel } from "./shared";

/* ---------------- URL slug ---------------- */
const SLUG_STOP = new Set("a an the and or but of in on at to for with by is are was were be from as".split(" "));

export function slugify(input: string, opts: { removeStop: boolean; maxLength: number; separator: "-" | "_" }) {
  let words = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter(Boolean);
  if (opts.removeStop && words.length > 2) words = words.filter((w) => !SLUG_STOP.has(w));
  let slug = words.join(opts.separator);
  if (slug.length > opts.maxLength) slug = slug.slice(0, opts.maxLength).replace(new RegExp(`\\${opts.separator}[^\\${opts.separator}]*$`), "");
  return slug;
}

export function SlugTool() {
  const [text, setText] = useState("");
  const [removeStop, setRemoveStop] = useState(true);
  const [maxLength, setMaxLength] = useState(60);
  const [separator, setSeparator] = useState<"-" | "_">("-");
  const lines = text.split("\n").filter((l) => l.trim());
  const slugs = lines.map((l) => slugify(l, { removeStop, maxLength, separator }));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel className="space-y-4">
        <div>
          <label htmlFor="sl-in" className="label">Titles (one per line)</label>
          <textarea id="sl-in" rows={8} value={text} onChange={(e) => setText(e.target.value)} className="input" placeholder={"10 Best SEO Tips for Small Businesses in 2026!\nCafé & Bakery Marketing Guide"} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={removeStop} onChange={(e) => setRemoveStop(e.target.checked)} className="size-4 accent-[var(--color-primary)]" /> Remove stop words</label>
          <div><label htmlFor="sl-max" className="label">Max length</label><input id="sl-max" type="number" min={10} max={200} value={maxLength} onChange={(e) => setMaxLength(Math.min(200, Math.max(10, Number(e.target.value) || 60)))} className="input" /></div>
          <div><label htmlFor="sl-sep" className="label">Separator</label><select id="sl-sep" value={separator} onChange={(e) => setSeparator(e.target.value as "-" | "_")} className="input"><option value="-">Hyphen (-)</option><option value="_">Underscore (_)</option></select></div>
        </div>
      </Panel>
      <Panel>
        <div className="mb-3 flex items-center justify-between"><p className="label mb-0">SEO-friendly slugs</p><CopyButton text={slugs.join("\n")} label="Copy all" /></div>
        {slugs.length === 0 ? <p className="py-8 text-center text-sm text-muted">Slugs appear as you type.</p> : (
          <ul className="space-y-2">
            {slugs.map((s, i) => (
              <li key={i} className="flex items-center justify-between gap-3 rounded-lg bg-surface px-4 py-2.5">
                <code className="break-all font-mono text-sm text-primary-dark">/{s}</code>
                <CopyButton text={s} label="" />
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-muted">Tip: use hyphens, keep slugs short and include the main keyword. Hyphens are recommended by Google.</p>
      </Panel>
    </div>
  );
}

/* ---------------- robots.txt ---------------- */
interface Rule { agent: string; allow: string; disallow: string }

export function RobotsTool() {
  const [rules, setRules] = useState<Rule[]>([{ agent: "*", allow: "/", disallow: "/admin/\n/cart/\n/*?sort=" }]);
  const [sitemap, setSitemap] = useState("https://www.example.com/sitemap.xml");
  const [delay, setDelay] = useState("");
  const [blockAi, setBlockAi] = useState(false);

  const output = useMemo(() => {
    const out: string[] = [];
    for (const r of rules) {
      if (!r.agent.trim()) continue;
      out.push(`User-agent: ${r.agent.trim()}`);
      r.allow.split("\n").map((s) => s.trim()).filter(Boolean).forEach((p) => out.push(`Allow: ${p}`));
      r.disallow.split("\n").map((s) => s.trim()).filter(Boolean).forEach((p) => out.push(`Disallow: ${p}`));
      if (delay && Number(delay) > 0) out.push(`Crawl-delay: ${Number(delay)}`);
      out.push("");
    }
    if (blockAi) {
      for (const bot of ["GPTBot", "CCBot", "Google-Extended", "ClaudeBot", "PerplexityBot"]) out.push(`User-agent: ${bot}`, "Disallow: /", "");
    }
    if (sitemap.trim()) out.push(`Sitemap: ${sitemap.trim()}`);
    return out.join("\n").trim() + "\n";
  }, [rules, sitemap, delay, blockAi]);

  const update = (i: number, patch: Partial<Rule>) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        {rules.map((r, i) => (
          <Panel key={i} className="space-y-3">
            <div className="flex items-end gap-3">
              <div className="flex-1"><label className="label" htmlFor={`rb-a${i}`}>User-agent</label><input id={`rb-a${i}`} value={r.agent} onChange={(e) => update(i, { agent: e.target.value })} className="input" list="bots" /></div>
              {rules.length > 1 && <button type="button" aria-label="Remove rule group" onClick={() => setRules((rs) => rs.filter((_, j) => j !== i))} className="rounded-lg border border-line p-2.5 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label" htmlFor={`rb-al${i}`}>Allow (one path per line)</label><textarea id={`rb-al${i}`} rows={3} value={r.allow} onChange={(e) => update(i, { allow: e.target.value })} className="input font-mono text-sm" /></div>
              <div><label className="label" htmlFor={`rb-d${i}`}>Disallow (one path per line)</label><textarea id={`rb-d${i}`} rows={3} value={r.disallow} onChange={(e) => update(i, { disallow: e.target.value })} className="input font-mono text-sm" /></div>
            </div>
          </Panel>
        ))}
        <datalist id="bots">{["*", "Googlebot", "Bingbot", "Googlebot-Image", "DuckDuckBot", "YandexBot"].map((b) => <option key={b} value={b} />)}</datalist>
        <button type="button" onClick={() => setRules((rs) => [...rs, { agent: "Googlebot", allow: "", disallow: "" }])} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-dark"><Plus className="size-4" /> Add rule group</button>
        <Panel className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label" htmlFor="rb-s">Sitemap URL</label><input id="rb-s" value={sitemap} onChange={(e) => setSitemap(e.target.value)} className="input" /></div>
          <div><label className="label" htmlFor="rb-cd">Crawl-delay (seconds)</label><input id="rb-cd" type="number" min={0} max={60} value={delay} onChange={(e) => setDelay(e.target.value)} className="input" placeholder="None" /></div>
          <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" checked={blockAi} onChange={(e) => setBlockAi(e.target.checked)} className="size-4 accent-[var(--color-primary)]" /> Block AI training crawlers</label>
        </Panel>
      </div>
      <Panel className="self-start">
        <div className="mb-3 flex items-center justify-between gap-2"><p className="label mb-0">robots.txt</p><div className="flex gap-2"><CopyButton text={output} /><DownloadButton text={output} filename="robots.txt" /></div></div>
        <pre className="max-h-[520px] overflow-auto rounded-lg bg-dark p-4 font-mono text-[0.82rem] leading-relaxed text-white/90">{output}</pre>
        <p className="mt-3 text-xs text-muted">Place this file at the root of your domain, e.g. https://www.example.com/robots.txt. Note: Crawl-delay is ignored by Googlebot.</p>
      </Panel>
    </div>
  );
}

/* ---------------- Schema markup ---------------- */
type SchemaType = "Organization" | "LocalBusiness" | "FAQPage" | "Article";

export function SchemaTool() {
  const [type, setType] = useState<SchemaType>("Organization");
  const [f, setF] = useState<Record<string, string>>({});
  const [faqs, setFaqs] = useState([{ q: "", a: "" }]);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  const json = useMemo(() => {
    const clean = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== undefined && !(Array.isArray(v) && v.length === 0)));
    const sameAs = (f.sameAs ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
    let data: Record<string, unknown>;
    switch (type) {
      case "Organization":
        data = clean({ "@context": "https://schema.org", "@type": "Organization", name: f.name, url: f.url, logo: f.logo, email: f.email, telephone: f.phone, sameAs });
        break;
      case "LocalBusiness":
        data = clean({
          "@context": "https://schema.org", "@type": "LocalBusiness", name: f.name, url: f.url, image: f.logo, telephone: f.phone, priceRange: f.price,
          address: f.street || f.city ? clean({ "@type": "PostalAddress", streetAddress: f.street, addressLocality: f.city, postalCode: f.zip, addressCountry: f.country }) : undefined,
          openingHours: f.hours, sameAs,
        });
        break;
      case "FAQPage":
        data = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.filter((x) => x.q && x.a).map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) };
        break;
      case "Article":
        data = clean({ "@context": "https://schema.org", "@type": "Article", headline: f.headline, image: f.logo, datePublished: f.date, author: f.author ? { "@type": "Person", name: f.author } : undefined, publisher: f.name ? { "@type": "Organization", name: f.name } : undefined, mainEntityOfPage: f.url });
        break;
    }
    return JSON.stringify(data, null, 2);
  }, [type, f, faqs]);

  const snippet = `<script type="application/ld+json">\n${json}\n</script>`;
  const input = (k: string, label: string, ph = "", t = "text") => (
    <div key={k}><label htmlFor={`sc-${k}`} className="label">{label}</label><input id={`sc-${k}`} type={t} value={f[k] ?? ""} onChange={set(k)} className="input" placeholder={ph} /></div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel className="space-y-4">
        <div>
          <label htmlFor="sc-type" className="label">Schema type</label>
          <select id="sc-type" value={type} onChange={(e) => setType(e.target.value as SchemaType)} className="input">
            {(["Organization", "LocalBusiness", "FAQPage", "Article"] as const).map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        {type === "FAQPage" ? (
          <div className="space-y-3">
            {faqs.map((x, i) => (
              <div key={i} className="space-y-2 rounded-lg border border-line p-3">
                <input aria-label={`Question ${i + 1}`} value={x.q} onChange={(e) => setFaqs((p) => p.map((y, j) => (j === i ? { ...y, q: e.target.value } : y)))} className="input" placeholder={`Question ${i + 1}`} />
                <textarea aria-label={`Answer ${i + 1}`} rows={2} value={x.a} onChange={(e) => setFaqs((p) => p.map((y, j) => (j === i ? { ...y, a: e.target.value } : y)))} className="input" placeholder="Answer" />
                {faqs.length > 1 && <button type="button" onClick={() => setFaqs((p) => p.filter((_, j) => j !== i))} className="text-xs text-red-600">Remove</button>}
              </div>
            ))}
            <button type="button" onClick={() => setFaqs((p) => [...p, { q: "", a: "" }])} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-dark"><Plus className="size-4" /> Add question</button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {type === "Article" && input("headline", "Headline")}
            {type === "Article" && input("author", "Author name")}
            {type === "Article" && input("date", "Date published", "", "date")}
            {input("name", type === "Article" ? "Publisher name" : "Business name")}
            {input("url", "URL", "https://")}
            {input("logo", type === "Article" ? "Image URL" : "Logo / image URL", "https://")}
            {type !== "Article" && input("phone", "Phone", "+91 …")}
            {type === "Organization" && input("email", "Email")}
            {type === "LocalBusiness" && <>{input("street", "Street address")}{input("city", "City")}{input("zip", "Postal code")}{input("country", "Country code", "IN")}{input("hours", "Opening hours", "Mo-Sa 09:30-18:30")}{input("price", "Price range", "$$")}</>}
            {type !== "Article" && (
              <div className="sm:col-span-2"><label htmlFor="sc-sameAs" className="label">Social profile URLs (one per line)</label><textarea id="sc-sameAs" rows={3} value={f.sameAs ?? ""} onChange={set("sameAs")} className="input" /></div>
            )}
          </div>
        )}
      </Panel>
      <Panel className="self-start">
        <div className="mb-3 flex items-center justify-between"><p className="label mb-0">JSON-LD</p><CopyButton text={snippet} /></div>
        <pre className="max-h-[560px] overflow-auto rounded-lg bg-dark p-4 font-mono text-[0.8rem] leading-relaxed text-white/90">{snippet}</pre>
        <p className="mt-3 text-xs text-muted">Paste into your page&apos;s &lt;head&gt;, then validate with Google&apos;s Rich Results Test.</p>
      </Panel>
    </div>
  );
}
