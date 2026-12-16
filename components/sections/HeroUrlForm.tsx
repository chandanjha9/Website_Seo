"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";

const VALID = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i;

/**
 * Hero "enter your website" box → opens the project form page with the URL prefilled.
 * The target page is prefetched while the visitor types, so the click opens it straight away;
 * the button shows a spinner while it loads.
 */
export function HeroUrlForm({ placeholder, buttonLabel, targetPage }: { placeholder: string; buttonLabel: string; targetPage: string }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const target = targetPage.startsWith("/") ? targetPage : `/${targetPage}`;
  const hrefFor = (v: string) => `${target}?website=${encodeURIComponent(v)}`;

  // Warm up the page as soon as the hero is shown, then the exact URL once a valid site is typed.
  useEffect(() => {
    router.prefetch(target);
  }, [router, target]);
  useEffect(() => {
    const v = url.trim();
    if (!VALID.test(v)) return;
    const t = window.setTimeout(() => router.prefetch(hrefFor(v)), 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, router, target]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const v = url.trim();
        if (!VALID.test(v)) {
          setError("Please enter a valid website, e.g. yourwebsite.com");
          return;
        }
        startTransition(() => router.push(hrefFor(v)));
      }}
      className="w-full max-w-xl"
      noValidate
    >
      <div className="flex flex-col gap-2 rounded-xl bg-white p-2 shadow-[var(--shadow-card-hover)] ring-1 ring-line sm:flex-row sm:items-center">
        <label htmlFor="hero-url" className="sr-only">Your website address</label>
        <input
          id="hero-url"
          value={url}
          onChange={(e) => { setUrl(e.target.value); setError(null); }}
          placeholder={placeholder}
          inputMode="url"
          autoComplete="url"
          aria-invalid={!!error}
          aria-describedby={error ? "hero-url-error" : undefined}
          className="min-w-0 flex-1 rounded-lg px-4 py-3 text-[1rem] text-ink outline-none placeholder:text-muted/70"
        />
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="btn-fx inline-flex items-center justify-center gap-2 rounded-lg bg-[linear-gradient(135deg,var(--color-accent),var(--color-accent-hover))] px-6 py-3 font-semibold text-white shadow-[0_10px_24px_-10px_var(--color-accent)] disabled:opacity-90"
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Opening…
            </>
          ) : (
            <>
              {buttonLabel} <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
      {error && <p id="hero-url-error" role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </form>
  );
}
