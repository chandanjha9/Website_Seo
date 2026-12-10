"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { cn } from "@/lib/utils";

export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={!text}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className={cn("inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink hover:border-primary disabled:opacity-50", className)}
    >
      {done ? <Check className="size-4 text-success" /> : <Copy className="size-4" />} {done ? "Copied" : label}
    </button>
  );
}

export function DownloadButton({ text, filename, mime = "text/plain" }: { text: string; filename: string; mime?: string }) {
  return (
    <button
      type="button"
      disabled={!text}
      onClick={() => {
        const url = URL.createObjectURL(new Blob([text], { type: mime }));
        const a = Object.assign(document.createElement("a"), { href: url, download: filename });
        a.click();
        URL.revokeObjectURL(url);
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink hover:border-primary disabled:opacity-50"
    >
      <Download className="size-4" /> Download
    </button>
  );
}

/** Rough Google SERP pixel width (Arial ~16px for titles, ~13px for descriptions). */
export function pixelWidth(text: string, size: 20 | 14) {
  const narrow = /[ijlI.,'|!:;ft ]/;
  const wide = /[mwMW@%]/;
  let w = 0;
  for (const ch of text) w += narrow.test(ch) ? 0.3 : wide.test(ch) ? 0.85 : /[A-Z]/.test(ch) ? 0.65 : 0.52;
  return Math.round(w * size);
}

export function LengthMeter({ value, min, max, unit = "chars" }: { value: number; min: number; max: number; unit?: string }) {
  const ok = value >= min && value <= max;
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line">
        <div className={cn("h-full transition-all", ok ? "bg-success" : value > max ? "bg-red-500" : "bg-secondary")} style={{ width: `${pct}%` }} />
      </div>
      <p className={cn("mt-1 text-xs", ok ? "text-success" : value > max ? "text-red-600" : "text-muted")}>
        {value} {unit} · recommended {min}–{max}
      </p>
    </div>
  );
}

export function SerpPreview({ title, description, url }: { title: string; description: string; url: string }) {
  return (
    <div className="rounded-xl border border-line bg-white p-5" aria-label="Google search result preview">
      <p className="truncate text-[0.82rem] text-[#202124]">{url}</p>
      <p className="mt-1 max-w-[600px] truncate text-[1.25rem] leading-snug text-[#1a0dab]">{title || "Your page title"}</p>
      <p className="mt-1 line-clamp-2 max-w-[600px] text-[0.875rem] leading-relaxed text-[#4d5156]">{description || "Your meta description will appear here."}</p>
    </div>
  );
}

export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-[var(--radius-card)] border border-line bg-white p-6 shadow-[var(--shadow-card)]", className)}>{children}</div>;
}
