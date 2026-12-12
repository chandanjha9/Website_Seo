import Image from "next/image";
import type { WebsiteSettings } from "@/lib/content/types";

/** Uploaded logo if set in Website Settings, otherwise a built-in placeholder wordmark. */
export function Logo({
  general,
  inverted = false,
}: {
  general: WebsiteSettings["general"];
  inverted?: boolean;
}) {
  if (general.logo) {
    const img = (
      <Image
        src={general.logo.url}
        alt={general.logo.alt || general.siteName}
        width={general.logo.width ?? 180}
        height={general.logo.height ?? 48}
        className="h-10 w-auto max-w-full object-contain sm:h-[52px]"
        priority
      />
    );
    return inverted ? <span className="inline-flex rounded-xl bg-white px-3 py-1.5 shadow-sm">{img}</span> : img;
  }
  const [first, ...rest] = general.siteName.split(" ");
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 40 40" className="size-9 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="var(--color-primary)" />
        <path d="M10 27 L17 19 L22 23 L30 13" stroke="#fff" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="30" cy="13" r="3.4" fill="var(--color-accent)" />
      </svg>
      <span className="leading-none">
        <span className={`block text-[1.15rem] font-bold tracking-tight ${inverted ? "text-white" : "text-ink"}`}>
          {first}
          <span className="text-accent">{rest.length ? "" : "."}</span>
        </span>
        {rest.length > 0 && (
          <span className={`block text-[0.68rem] font-semibold uppercase tracking-[0.22em] ${inverted ? "text-white/70" : "text-primary-dark"}`}>
            {rest.join(" ")}
          </span>
        )}
      </span>
    </span>
  );
}
