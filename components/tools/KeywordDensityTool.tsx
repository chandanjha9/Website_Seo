"use client";

import { useMemo, useState } from "react";
import { Panel } from "./shared";
import { cn } from "@/lib/utils";

const STOP = new Set("a an and are as at be but by for from has have he her his i if in into is it its me my no not of on or our she so that the their them then there these they this to was we were what when which who will with you your can do does did just about more also than very".split(" "));

function ngrams(words: string[], n: number, skipStop: boolean) {
  const counts = new Map<string, number>();
  for (let i = 0; i + n <= words.length; i++) {
    const gram = words.slice(i, i + n);
    if (skipStop && (STOP.has(gram[0]) || STOP.has(gram[n - 1]))) continue;
    const key = gram.join(" ");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].filter(([, c]) => n === 1 || c > 1).sort((a, b) => b[1] - a[1]).slice(0, 15);
}

export function KeywordDensityTool() {
  const [text, setText] = useState("");
  const [skipStop, setSkipStop] = useState(true);
  const [n, setN] = useState<1 | 2 | 3>(1);
  const [focus, setFocus] = useState("");

  const words = useMemo(() => text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [], [text]);
  const rows = useMemo(() => ngrams(words, n, skipStop), [words, n, skipStop]);
  const focusCount = useMemo(() => {
    const f = focus.trim().toLowerCase();
    if (!f) return 0;
    const re = new RegExp(`\\b${f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    return (text.match(re) ?? []).length;
  }, [text, focus]);
  const focusDensity = words.length ? ((focusCount * focus.trim().split(/\s+/).length) / words.length) * 100 : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
      <Panel>
        <label htmlFor="kd-text" className="label">Paste your content</label>
        <textarea id="kd-text" rows={14} value={text} onChange={(e) => setText(e.target.value)} className="input font-[inherit]" placeholder="Paste article or page text here…" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="kd-focus" className="label">Focus keyword (optional)</label>
            <input id="kd-focus" value={focus} onChange={(e) => setFocus(e.target.value)} className="input" placeholder="e.g. seo services" />
          </div>
          <label className="flex items-center gap-2 self-end pb-3 text-sm">
            <input type="checkbox" checked={skipStop} onChange={(e) => setSkipStop(e.target.checked)} className="size-4 accent-[var(--color-primary)]" />
            Ignore common stop words
          </label>
        </div>
      </Panel>
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-3">
          {[["Words", words.length], ["Unique", new Set(words).size], ["Reading", `${Math.max(1, Math.round(words.length / 220))} min`]].map(([l, v]) => (
            <Panel key={l} className="p-4 text-center">
              <p className="font-mono text-2xl font-medium text-primary-dark">{v}</p>
              <p className="text-xs text-muted">{l}</p>
            </Panel>
          ))}
        </div>
        {focus.trim() && (
          <Panel className="p-4">
            <p className="text-sm text-muted">“{focus}” appears <strong className="text-ink">{focusCount}×</strong> · density <strong className={cn(focusDensity > 3 ? "text-red-600" : "text-success")}>{focusDensity.toFixed(2)}%</strong></p>
            {focusDensity > 3 && <p className="mt-1 text-xs text-red-600">Above ~3% can read as keyword stuffing. Write naturally.</p>}
          </Panel>
        )}
        <Panel className="p-0">
          <div className="flex border-b border-line" role="tablist">
            {([1, 2, 3] as const).map((k) => (
              <button key={k} role="tab" aria-selected={n === k} onClick={() => setN(k)} className={cn("flex-1 py-3 text-sm font-medium", n === k ? "border-b-2 border-primary text-primary-dark" : "text-muted")}>
                {k} word{k > 1 ? "s" : ""}
              </button>
            ))}
          </div>
          {rows.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">Results appear as you type.</p>
          ) : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase text-muted"><th className="p-3 pl-5">Keyword</th><th className="p-3">Count</th><th className="p-3 pr-5">Density</th></tr></thead>
              <tbody>
                {rows.map(([k, c]) => (
                  <tr key={k} className="border-t border-line">
                    <td className="p-3 pl-5 font-medium text-ink">{k}</td>
                    <td className="p-3">{c}</td>
                    <td className="p-3 pr-5">{((c * n) / words.length * 100).toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </div>
  );
}
