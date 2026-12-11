"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Bold, Eye, Heading2, Heading3, Italic, Link2, List, ListOrdered, Loader2, Pencil, Search, X } from "lucide-react";
import { listLinkTargets, type LinkTarget } from "@/app/admin/link-targets";
import { cn } from "@/lib/utils";

const inputCls = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

// The list is the same for every editor on the page: load it once.
let targetsPromise: ReturnType<typeof listLinkTargets> | null = null;

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Textarea with a small toolbar. `html` mode edits HTML (bold, headings, lists, links);
 * `text` mode edits plain text where links are written as [text](/page).
 * Both get the "Internal link" picker, which lists every published page, post and tool.
 */
export function TextEditor({ id, mode, value, onChange, placeholder, rows }: { id: string; mode: "html" | "text"; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [picker, setPicker] = useState(false);
  const [preview, setPreview] = useState(false);
  const html = mode === "html";

  /** Replaces the current selection with before + selected + after and keeps the selection on the text. */
  const wrap = (before: string, after: string, fallback = "") => {
    const ta = ref.current;
    if (!ta) return;
    const { selectionStart: s, selectionEnd: e } = ta;
    const selected = value.slice(s, e) || fallback;
    onChange(value.slice(0, s) + before + selected + after + value.slice(e));
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(s + before.length, s + before.length + selected.length);
    });
  };

  const insertLink = (url: string, title: string) => {
    const ta = ref.current;
    const sel = ta ? value.slice(ta.selectionStart, ta.selectionEnd) : "";
    const text = sel || title;
    if (html) wrap(`<a href="${escapeHtml(url)}">`, "</a>", sel ? "" : escapeHtml(text));
    else wrap("[", `](${url})`, sel ? "" : text.replace(/[[\]]/g, ""));
    setPicker(false);
  };

  const lines = (tag: "ul" | "ol") => {
    const ta = ref.current;
    if (!ta) return;
    const { selectionStart: s, selectionEnd: e } = ta;
    const items = (value.slice(s, e) || "List item").split("\n").filter(Boolean).map((l) => `  <li>${l}</li>`).join("\n");
    onChange(value.slice(0, s) + `<${tag}>\n${items}\n</${tag}>` + value.slice(e));
  };

  const linkCount = useMemo(() => (html ? (value.match(/<a\s[^>]*href="\//g) ?? []).length : (value.match(/\]\(\//g) ?? []).length), [value, html]);

  const tool = "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-40";
  return (
    <div className="rounded-lg border border-slate-300 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
      <div className="relative flex flex-wrap items-center gap-0.5 rounded-t-lg border-b border-slate-200 bg-slate-50 px-1.5 py-1">
        {html && (
          <>
            <button type="button" className={tool} disabled={preview} onClick={() => wrap("<strong>", "</strong>", "bold text")} title="Bold" aria-label="Bold"><Bold className="size-3.5" /></button>
            <button type="button" className={tool} disabled={preview} onClick={() => wrap("<em>", "</em>", "italic text")} title="Italic" aria-label="Italic"><Italic className="size-3.5" /></button>
            <button type="button" className={tool} disabled={preview} onClick={() => wrap("<h2>", "</h2>", "Heading")} title="Heading 2" aria-label="Heading 2"><Heading2 className="size-3.5" /></button>
            <button type="button" className={tool} disabled={preview} onClick={() => wrap("<h3>", "</h3>", "Sub-heading")} title="Heading 3" aria-label="Heading 3"><Heading3 className="size-3.5" /></button>
            <button type="button" className={tool} disabled={preview} onClick={() => lines("ul")} title="Bullet list" aria-label="Bullet list"><List className="size-3.5" /></button>
            <button type="button" className={tool} disabled={preview} onClick={() => lines("ol")} title="Numbered list" aria-label="Numbered list"><ListOrdered className="size-3.5" /></button>
            <button
              type="button"
              className={tool}
              disabled={preview}
              title="External link"
              onClick={() => {
                const url = prompt("Link URL (https://…)", "https://");
                if (!url || !/^(https?:\/\/|mailto:|tel:)/i.test(url)) return;
                wrap(`<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">`, "</a>", "link text");
              }}
            >
              <Link2 className="size-3.5" /> Link
            </button>
            <span className="mx-1 h-4 w-px bg-slate-300" aria-hidden="true" />
          </>
        )}
        <button type="button" className={cn(tool, "bg-primary/10 text-primary-dark hover:bg-primary/20")} disabled={preview} onClick={() => setPicker((p) => !p)} aria-expanded={picker}>
          <Link2 className="size-3.5" /> Internal link
        </button>
        {linkCount > 0 && <span className="ml-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">{linkCount} internal link{linkCount === 1 ? "" : "s"}</span>}
        {html && (
          <button type="button" className={cn(tool, "ml-auto")} onClick={() => setPreview((p) => !p)}>
            {preview ? <><Pencil className="size-3.5" /> Edit</> : <><Eye className="size-3.5" /> Preview</>}
          </button>
        )}
        {picker && <LinkPicker onPick={insertLink} onClose={() => setPicker(false)} />}
      </div>
      {preview ? (
        // Admin-only preview of the editor's own text; the public site renders the sanitised copy.
        <div className="prose-cms max-h-[480px] min-h-[180px] overflow-auto rounded-b-lg bg-white p-4 text-sm" dangerouslySetInnerHTML={{ __html: value }} />
      ) : (
        <textarea
          ref={ref}
          id={id}
          rows={rows ?? (html ? 10 : 3)}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn("block w-full resize-y rounded-b-lg border-0 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none", html && "font-mono text-xs")}
        />
      )}
      {!html && <p className="border-t border-slate-100 px-3 py-1 text-[11px] text-slate-400">Select words, then “Internal link” — or type <code>[text](/page-url)</code>.</p>}
    </div>
  );
}

function LinkPicker({ onPick, onClose }: { onPick: (url: string, title: string) => void; onClose: () => void }) {
  const [items, setItems] = useState<LinkTarget[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [custom, setCustom] = useState("");
  const [loading, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const [customError, setCustomError] = useState<string | null>(null);
  const addCustom = () => {
    const url = custom.trim();
    if (!/^\/[a-z0-9\-/#?=&_.]*$/i.test(url)) return setCustomError("Use a site path starting with /, e.g. /services/seo");
    onPick(url, url);
  };

  useEffect(() => {
    start(async () => {
      targetsPromise ??= listLinkTargets();
      const res = await targetsPromise;
      if (res.ok) setItems(res.items);
      else {
        targetsPromise = null;
        setError(res.error);
      }
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && onClose();
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [onClose]);

  const term = q.trim().toLowerCase();
  const shown = (items ?? []).filter((i) => !term || i.title.toLowerCase().includes(term) || i.url.includes(term)).slice(0, 60);

  return (
    <div ref={box} className="absolute left-0 top-full z-30 mt-1 w-[min(420px,90vw)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-700">Link to a page on this website</p>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded p-0.5 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
        <input
          autoFocus
          aria-label="Search pages"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // don't submit the surrounding page form
            if (shown[0]) onPick(shown[0].url, shown[0].title);
          }} placeholder="Search pages, blog posts, tools…" className={cn(inputCls, "pl-8")} />
      </div>
      <ul className="mt-2 max-h-64 overflow-y-auto">
        {loading && <li className="flex items-center gap-2 p-2 text-xs text-slate-500"><Loader2 className="size-3.5 animate-spin" /> Loading pages…</li>}
        {error && <li className="p-2 text-xs text-red-600">{error}</li>}
        {items && shown.length === 0 && <li className="p-2 text-xs text-slate-500">No matching published page.</li>}
        {shown.map((i) => (
          <li key={i.url}>
            <button type="button" onClick={() => onPick(i.url, i.title)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-primary/10">
              <span className="w-10 shrink-0 rounded bg-slate-100 px-1 py-0.5 text-center text-[10px] font-medium text-slate-500">{i.kind}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-slate-800">{i.title}</span>
                <span className="block truncate font-mono text-[11px] text-slate-400">{i.url}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {/* Not a <form>: the editor usually sits inside the page's own form. */}
      <div className="mt-2 flex gap-2 border-t border-slate-100 pt-2">
        <input
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            addCustom();
          }}
          placeholder="Or type a path: /services/seo#pricing"
          aria-label="Custom internal path"
          className={cn(inputCls, "py-1.5 text-xs")}
        />
        <button type="button" onClick={addCustom} className="shrink-0 rounded-lg bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-dark">Add</button>
      </div>
      {customError && <p className="mt-1 text-[11px] text-red-600">{customError}</p>}
    </div>
  );
}
