"use client";

import Image from "next/image";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import type { SitePopupSettings } from "@/lib/content/types";
import { Accent } from "@/components/ui/Accent";
import { CtaButton } from "@/components/ui/CtaButton";
import { ContactForm } from "@/components/forms/ContactForm";

const DAY = 24 * 60 * 60 * 1000;
const WINDOW: Record<SitePopupSettings["frequency"], number> = { session: 0, day: DAY, week: 7 * DAY, always: -1 };

/** "/blog/*" matches /blog and everything below it; otherwise an exact match (trailing slash ignored). */
export function pathMatches(path: string, pattern: string) {
  const clean = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
  const p = clean(path);
  if (pattern.endsWith("/*")) {
    const base = clean(pattern.slice(0, -2)) || "/";
    return base === "/" || p === base || p.startsWith(base + "/");
  }
  return p === clean(pattern);
}

export function popupAllowedOn(s: SitePopupSettings, path: string) {
  if ((s.excludePaths ?? []).some((x) => pathMatches(path, x))) return false;
  if (s.showOn === "home") return path === "/";
  if (s.showOn === "paths") return (s.paths ?? []).some((x) => pathMatches(path, x));
  return true;
}

/** A content change re-shows the popup to people who dismissed the previous one. */
function storageKey(s: SitePopupSettings) {
  let h = 0;
  for (const c of `${s.title}|${s.text}|${s.content}`) h = (h * 31 + c.charCodeAt(0)) | 0;
  return `rv-popup-${(h >>> 0).toString(36)}`;
}

function recentlySeen(s: SitePopupSettings) {
  const win = WINDOW[s.frequency] ?? DAY;
  if (win < 0) return false;
  try {
    const key = storageKey(s);
    if (win === 0) return sessionStorage.getItem(key) === "1";
    const at = Number(localStorage.getItem(key));
    return Number.isFinite(at) && at > 0 && Date.now() - at < win;
  } catch {
    return false; // storage blocked: show it, but only once per page view
  }
}

function markSeen(s: SitePopupSettings) {
  try {
    const key = storageKey(s);
    if (s.frequency === "session") sessionStorage.setItem(key, "1");
    else localStorage.setItem(key, String(Date.now()));
  } catch {
    /* ignore */
  }
}

/** Centred site popup configured in Admin → Popup. Add ?popup=preview to any URL to see it immediately. */
export function SitePopup({ settings, whatsappHref }: { settings: SitePopupSettings; whatsappHref: string | null }) {
  if (!settings) return null;
  // usePathname/useSearchParams are request data → keep them behind Suspense.
  return (
    <Suspense fallback={null}>
      <PopupController settings={settings} whatsappHref={whatsappHref} />
    </Suspense>
  );
}

function PopupController({ settings: s, whatsappHref }: { settings: SitePopupSettings; whatsappHref: string | null }) {
  const path = usePathname();
  const preview = useSearchParams().get("popup") === "preview";
  // Remember which page it opened on, so following a link inside it closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);

  const show = useCallback(() => {
    setOpenOn(path);
    if (!preview) markSeen(s);
  }, [s, preview, path]);

  useEffect(() => {
    if (preview) {
      const t = window.setTimeout(() => setOpenOn(path), 300);
      return () => window.clearTimeout(t);
    }
    if (!s.enabled || !popupAllowedOn(s, path) || recentlySeen(s)) return;
    // Automated browsers (tests, crawlers) never get the marketing popup.
    if (navigator.webdriver) return;
    let done = false;
    const fire = () => {
      if (done || recentlySeen(s)) return;
      done = true;
      show();
    };
    const timer = window.setTimeout(fire, Math.max(0, s.delaySeconds) * 1000);
    const onLeave = (e: MouseEvent) => {
      if (e.clientY <= 0 && !e.relatedTarget) fire();
    };
    if (s.exitIntent && window.matchMedia("(pointer: fine)").matches) document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      done = true;
      window.clearTimeout(timer);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, [s, path, preview, show]);

  if (openOn !== path) return null;
  return <PopupDialog s={s} path={path} whatsappHref={whatsappHref} onClose={() => setOpenOn(null)} />;
}

function PopupDialog({ s, path, whatsappHref, onClose }: { s: SitePopupSettings; path: string; whatsappHref: string | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  const form = s.content !== "button";
  const services = s.services?.length ? s.services : ["SEO Services", "Other"];
  return (
    <dialog
      ref={ref}
      aria-labelledby="site-popup-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="site-popup m-auto max-h-[92dvh] w-[min(940px,calc(100vw-1.5rem))] overflow-hidden rounded-[var(--radius-card)] bg-white p-0 text-ink shadow-[0_30px_80px_-20px_rgb(8_47_48/0.6)] backdrop:bg-[rgb(8_47_48/0.6)] backdrop:backdrop-blur-[3px]"
    >
      <div className={s.image ? "grid md:grid-cols-[0.9fr_1.1fr]" : undefined}>
        {s.image && (
          <div className="relative hidden min-h-full bg-primary-dark md:block">
            <Image src={s.image.url} alt={s.image.alt} fill sizes="420px" className="object-cover" />
          </div>
        )}
        <div className="relative max-h-[92dvh] overflow-y-auto p-6 sm:p-8">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-primary to-accent" />
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close popup"
            className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-primary-soft hover:text-primary-dark"
          >
            <X className="size-5" />
          </button>
          {s.badge && <p className="mb-3 inline-flex rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-dark">{s.badge}</p>}
          <h2 id="site-popup-title" className="pr-8 text-2xl leading-tight sm:text-[1.75rem] [&_.accent]:text-accent [&_.accent]:not-italic">
            <Accent text={s.title} />
          </h2>
          {s.text && <p className="mt-3 text-muted">{s.text}</p>}
          <div className="mt-6">
            {form ? (
              <ContactForm services={services} sourcePage={`${path} (popup)`} variant="project" submitLabel={s.submitLabel || "Submit"} idPrefix="popup" />
            ) : (
              s.cta && <CtaButton cta={s.cta} whatsappHref={whatsappHref} size="lg" arrow />
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
