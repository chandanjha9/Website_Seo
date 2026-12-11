import Link from "next/link";
import { Fragment } from "react";
import { cn } from "@/lib/utils";

const LINK = /\[([^\]\n]{1,200})\]\(([^)\s]{1,500})\)/g;

/** Only site paths, in-page anchors and http(s) URLs become links; anything else stays text. */
function safeHref(href: string): { href: string; internal: boolean } | null {
  if (/^\/(?!\/)/.test(href) || href.startsWith("#")) return { href, internal: true };
  if (/^https?:\/\//i.test(href)) return { href, internal: false };
  return null;
}

/**
 * Renders CMS plain text where `[words](/page)` becomes a link (no HTML injection).
 * Internal links get the highlighted `.internal-link` style; `tone="dark"` suits dark backgrounds.
 */
export function LinkedText({ text, tone = "light" }: { text: string; tone?: "light" | "dark" }) {
  if (!text || !text.includes("](")) return <>{text}</>;
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const [whole, label, raw] = m;
    const at = m.index ?? 0;
    const target = safeHref(raw);
    if (!target) continue;
    if (at > last) out.push(<Fragment key={`t${at}`}>{text.slice(last, at)}</Fragment>);
    const cls = cn("internal-link", tone === "dark" && "internal-link-dark");
    out.push(
      target.internal ? (
        <Link key={`l${at}`} href={target.href} className={cls}>{label}</Link>
      ) : (
        <a key={`l${at}`} href={target.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{label}</a>
      ),
    );
    last = at + whole.length;
  }
  if (last < text.length) out.push(<Fragment key="end">{text.slice(last)}</Fragment>);
  return <>{out}</>;
}

/** Plain-text version (for meta tags and JSON-LD): keeps the words, drops the URLs. */
export function stripLinks(text: string) {
  return text ? text.replace(LINK, "$1") : text;
}
