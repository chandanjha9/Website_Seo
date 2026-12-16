import { BadgeCheck, Star } from "lucide-react";
import type { TestimonialsSection } from "@/lib/content/types";
import { Accent, plain } from "@/components/ui/Accent";
import { LinkedText } from "@/components/ui/LinkedText";
import { cn } from "@/lib/utils";

type Data = TestimonialsSection["data"];

/**
 * "Social wall" testimonials: a big headline scrolling sideways (marquee), a three-column wall of
 * post-style review cards each framed like a small app window, and a bar of avatars at the bottom.
 * Pure CSS motion (paused for reduced motion); every word comes from the admin.
 */
export function TestimonialSocialWall({ data: d }: { data: Data }) {
  const title = d.title || "What our clients say";
  const avatars = d.items.slice(0, 5);
  return (
    <div>
      {/* Marquee headline — the visible copy is aria-hidden; the real heading is for screen readers */}
      <h2 className="sr-only">{plain(title)}</h2>
      {d.eyebrow && (
        <p className="eyebrow-pill mx-auto mb-6 flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-primary-dark">
          <span className="size-1.5 rounded-full bg-[linear-gradient(135deg,var(--color-primary),var(--color-accent))]" aria-hidden="true" />
          {d.eyebrow}
        </p>
      )}
      <div aria-hidden="true" className="social-marquee relative -mx-5 overflow-hidden py-2 md:mx-0">
        <div className="social-marquee-track flex w-max">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {[0, 1, 2].map((i) => (
                <span key={i} className="flex items-center whitespace-nowrap px-6 text-[clamp(2.4rem,7vw,5.25rem)] font-extrabold leading-none tracking-[-0.04em] text-ink md:px-10">
                  {/* Wrapped so the flex row doesn't swallow the spaces between words */}
                  <span>
                    <Accent text={title} />
                  </span>
                  <span className="ml-12 inline-block size-3 rounded-full bg-[linear-gradient(135deg,var(--color-primary),var(--color-accent))] md:ml-20 md:size-4" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      {d.subtitle && <p className="mx-auto mt-5 max-w-2xl text-center text-[1.02rem] text-muted"><LinkedText text={d.subtitle} /></p>}

      {/* Wall of window cards */}
      <ul data-stagger className="mt-12 columns-1 gap-5 sm:columns-2 lg:columns-3">
        {d.items.map((t, i) => (
          <li key={i} className={cn("mb-5 break-inside-avoid", i >= 6 && "max-sm:hidden")}>
            <figure className="pcard overflow-hidden rounded-2xl border border-line bg-white shadow-[var(--shadow-card)]">
              {/* Window chrome */}
              <div className="flex items-center gap-1.5 border-b border-line bg-surface px-4 py-2.5" aria-hidden="true">
                <span className="size-2.5 rounded-full bg-accent/80" />
                <span className="size-2.5 rounded-full bg-secondary/80" />
                <span className="size-2.5 rounded-full bg-primary/80" />
                <span className="ml-3 truncate font-mono text-[0.68rem] text-muted">{(t.tag || "review").toLowerCase().replace(/\s+/g, "-")}.post</span>
              </div>
              <div className="p-5">
                <figcaption className="flex items-center gap-3">
                  <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-dark))] text-sm font-semibold text-white">
                    {t.name.trim().charAt(0).toUpperCase() || "?"}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 font-semibold leading-tight text-ink">
                      <span className="truncate">{t.name}</span>
                      {t.verified && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified client" />}
                    </span>
                    <span className="block truncate text-xs text-muted">{t.role}</span>
                  </span>
                </figcaption>
                <blockquote className="mt-3.5 text-[0.95rem] leading-relaxed text-ink">
                  <Highlighted quote={t.quote} phrase={t.highlight} />
                </blockquote>
                <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted">
                  {t.rating ? (
                    <span className="flex gap-0.5" role="img" aria-label={`${t.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, s) => (
                        <Star key={s} aria-hidden="true" className={cn("size-3.5", s < t.rating! ? "fill-secondary text-secondary" : "fill-line text-line")} />
                      ))}
                    </span>
                  ) : <span />}
                  <span>{[t.tag, t.date].filter(Boolean).join(" · ")}</span>
                </div>
              </div>
            </figure>
          </li>
        ))}
      </ul>

      {/* Bottom bar: avatars + line (no invented user counts) */}
      {(d.labels?.bar || avatars.length > 0) && (
        <div data-reveal className="mx-auto mt-6 flex w-fit max-w-full flex-wrap items-center justify-center gap-4 rounded-full border border-line bg-white px-5 py-3 shadow-[var(--shadow-card)]">
          <span className="flex -space-x-2.5" aria-hidden="true">
            {avatars.map((a, i) => (
              <span key={i} className="grid size-9 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-primary),var(--color-primary-dark))] text-xs font-semibold text-white ring-2 ring-white">
                {a.name.trim().charAt(0).toUpperCase()}
              </span>
            ))}
          </span>
          <span className="text-sm font-medium text-ink">{d.labels?.bar || "Growing brands across India trust us with their search"}</span>
        </div>
      )}
    </div>
  );
}

function Highlighted({ quote, phrase }: { quote: string; phrase?: string }) {
  const at = phrase ? quote.indexOf(phrase) : -1;
  if (!phrase || at < 0) return <>{quote}</>;
  return (
    <>
      {quote.slice(0, at)}
      <mark className="review-mark">{phrase}</mark>
      {quote.slice(at + phrase.length)}
    </>
  );
}
