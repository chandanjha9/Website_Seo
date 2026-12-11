import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandIcon } from "./BrandIcon";
import { cn, isExternal } from "@/lib/utils";
import type { CtaLink } from "@/lib/content/types";

const VARIANTS = {
  primary: "bg-[linear-gradient(135deg,var(--color-accent),var(--color-accent-hover))] text-white shadow-[0_10px_24px_-10px_var(--color-accent)] hover:shadow-[0_16px_32px_-12px_var(--color-accent)]",
  secondary: "bg-secondary text-ink shadow-[0_10px_24px_-12px_var(--color-secondary)] hover:brightness-105",
  outline: "border border-primary-dark/25 bg-white/60 text-primary-dark hover:border-primary-dark hover:bg-primary-dark hover:text-white hover:shadow-[0_12px_26px_-14px_var(--color-primary-dark)]",
  whatsapp: "bg-whatsapp text-white shadow-[0_10px_24px_-12px_rgb(37_211_102)] hover:brightness-95",
  ghost: "text-primary-dark hover:text-primary",
} as const;

/**
 * CMS button. The special url "whatsapp:" resolves to the configured WhatsApp link
 * (pass `whatsappHref`); if WhatsApp is disabled the button is not rendered.
 */
export function CtaButton({
  cta,
  whatsappHref,
  size = "md",
  className,
  arrow,
}: {
  cta: CtaLink;
  whatsappHref?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
  arrow?: boolean;
}) {
  const href = cta.url === "whatsapp:" ? whatsappHref : cta.url;
  if (!href) return null;
  const variant = cta.variant ?? (cta.url === "whatsapp:" ? "whatsapp" : "primary");
  const classes = cn(
    "btn-fx inline-flex items-center justify-center gap-2 rounded-xl font-semibold hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    size === "sm" && "px-4 py-2 text-sm",
    size === "md" && "px-6 py-3 text-[0.95rem]",
    size === "lg" && "px-7 py-3.5 text-base",
    VARIANTS[variant],
    className,
  );
  const content = (
    <>
      {variant === "whatsapp" && <BrandIcon platform="whatsapp" className="size-5" />}
      {cta.label}
      {arrow && <ArrowRight className="size-4" aria-hidden="true" />}
    </>
  );
  if (isExternal(href) || cta.newTab) {
    return (
      <a href={href} className={classes} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {content}
    </Link>
  );
}
