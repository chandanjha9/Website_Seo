import type { ReactNode } from "react";
import type { Heading, SectionStyle, WebsiteSettings } from "@/lib/content/types";
import { Accent } from "@/components/ui/Accent";
import { LinkedText } from "@/components/ui/LinkedText";
import { cn } from "@/lib/utils";

export interface SectionContext {
  settings: WebsiteSettings;
  whatsappHref: string | null;
  pathname: string;
}

const BG: Record<NonNullable<SectionStyle["background"]>, string> = {
  white: "bg-white",
  surface: "bg-surface",
  "primary-soft": "bg-primary-soft",
  dark: "on-dark bg-dark text-white/75 [&_h2]:text-white [&_h3]:text-white",
  primary: "on-dark bg-primary-dark text-white/85 [&_h2]:text-white [&_h3]:text-white",
};

const PAD = { sm: "py-10 md:py-12", md: "py-14 md:py-20", lg: "py-20 md:py-28" } as const;

export function SectionShell({
  style,
  children,
  className,
  id,
}: {
  style?: SectionStyle;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn(BG[style?.background ?? "white"], PAD[style?.paddingY ?? "md"], className)}>
      <div className="container-site">{children}</div>
    </section>
  );
}

export function SectionHeading({
  heading,
  align = "center",
  className,
}: {
  heading: Heading;
  align?: "center" | "left";
  className?: string;
}) {
  if (!heading.title && !heading.eyebrow) return null;
  return (
    <div data-reveal className={cn("mb-10 md:mb-14", align === "center" && "mx-auto max-w-3xl text-center", className)}>
      {heading.eyebrow && (
        <p className="eyebrow-pill mb-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-primary-dark">
          <span className="size-1.5 rounded-full bg-[linear-gradient(135deg,var(--color-primary),var(--color-accent))] shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-primary)_18%,transparent)]" aria-hidden="true" />
          {heading.eyebrow}
        </p>
      )}
      {heading.title && (
        <h2 className="text-[clamp(1.8rem,3.4vw,2.7rem)] tracking-[-0.02em]">
          <Accent text={heading.title} />
        </h2>
      )}
      {heading.subtitle && <p className="mt-4 text-[1.02rem] text-muted"><LinkedText text={heading.subtitle} /></p>}
    </div>
  );
}
