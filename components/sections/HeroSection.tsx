import Image from "next/image";
import { CheckCircle2, Clock } from "lucide-react";
import type { HeroSection as T } from "@/lib/content/types";
import { Accent } from "@/components/ui/Accent";
import { LinkedText } from "@/components/ui/LinkedText";
import { CtaButton } from "@/components/ui/CtaButton";
import { SectionShell, type SectionContext } from "./shared";
import { HeroUrlForm } from "./HeroUrlForm";
import { HeroVideo } from "./HeroVideo";

export function HeroSection({ section, ctx }: { section: T; ctx: SectionContext }) {
  const d = section.data;
  if (d.backgroundVideo?.url) return <VideoHero section={section} ctx={ctx} />;
  return (
    <SectionShell style={{ paddingY: "lg", ...section.style }} className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-primary/10 blur-3xl" />
      <div className="relative grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div className="animate-fade-up">
          {d.eyebrow && (
            <p className="mb-5 inline-flex rounded-full border border-primary/25 bg-white px-4 py-1.5 text-[0.8rem] font-medium text-primary-dark">
              {d.eyebrow}
            </p>
          )}
          <h1 className="text-[clamp(2.1rem,4.6vw,3.5rem)] font-bold leading-[1.12]">
            <Accent text={d.title} />
          </h1>
          <p className="mt-5 max-w-xl text-[1.08rem] leading-relaxed text-muted"><LinkedText text={d.description} /></p>
          {d.highlights && (
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {d.highlights.map((h) => (
                <li key={h} className="flex items-center gap-2 text-[0.93rem] text-ink">
                  <CheckCircle2 className="size-[18px] text-primary" aria-hidden="true" /> {h}
                </li>
              ))}
            </ul>
          )}
          {d.urlForm?.enabled && (
            <div className="mt-8">
              <HeroUrlForm placeholder={d.urlForm.placeholder || "yourwebsite.com"} buttonLabel={d.urlForm.buttonLabel || "Show Me What I'm Missing"} targetPage={d.urlForm.targetPage || "/get-started"} />
            </div>
          )}
          {d.ctas.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {d.ctas.map((c) => (
                <CtaButton key={c.label} cta={c} size="lg" whatsappHref={ctx.whatsappHref} arrow={c.variant === "primary"} />
              ))}
            </div>
          )}
          {d.note && (
            <p className="mt-4 flex flex-wrap items-center gap-1.5 text-sm text-muted">
              <Clock className="size-4" aria-hidden="true" />
              {d.urlForm?.enabled && ctx.settings.contact.phone && (
                <>or call <a href={`tel:${ctx.settings.contact.phone.replace(/s/g, "")}`} className="font-semibold text-ink underline underline-offset-4">{ctx.settings.contact.phone}</a> ·</>
              )}{" "}
              {d.note}
            </p>
          )}
        </div>

        <div className="animate-fade-up [animation-delay:150ms]">
          {d.image ? (
            <Image src={d.image.url} alt={d.image.alt} width={d.image.width ?? 640} height={d.image.height ?? 520} priority className="h-auto w-full rounded-[20px]" />
          ) : (
            <HeroIllustration />
          )}
        </div>
      </div>
    </SectionShell>
  );
}

/** Built-in illustration used until an admin uploads a hero image. */
function HeroIllustration() {
  const bars = [38, 52, 46, 64, 58, 76, 70, 88, 82, 96];
  return (
    <div className="relative mx-auto max-w-[520px]" aria-hidden="true">
      <div className="rounded-[20px] border border-line bg-white p-6 shadow-[var(--shadow-card-hover)]">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">Organic traffic</p>
            <p className="mt-1 font-mono text-3xl font-medium text-ink">48,920</p>
          </div>
          <span className="rounded-full bg-success/10 px-3 py-1 text-sm font-semibold text-success">▲ 186%</span>
        </div>
        <div className="mt-6 flex h-40 items-end gap-2">
          {bars.map((h, i) => (
            <div key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-primary-dark to-primary" style={{ height: `${h}%`, opacity: 0.45 + i * 0.055 }} />
          ))}
        </div>
        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-5 text-center">
          {[["Top 3", "142"], ["Leads", "+74%"], ["AI mentions", "31"]].map(([l, v]) => (
            <div key={l}>
              <p className="font-mono text-lg font-medium text-ink">{v}</p>
              <p className="text-xs text-muted">{l}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute -bottom-14 -left-6 hidden rounded-2xl border border-line bg-white px-5 py-4 shadow-[var(--shadow-card-hover)] sm:block">
        <p className="text-xs text-muted">Keyword position</p>
        <p className="font-semibold text-ink">
          #1 <span className="text-sm font-normal text-muted">“best seo agency”</span>
        </p>
      </div>
      <div className="absolute -right-4 -top-5 hidden rounded-2xl bg-accent px-4 py-3 text-white shadow-lg sm:block">
        <p className="text-xs opacity-90">Google · AI · Maps</p>
        <p className="font-semibold">Found everywhere</p>
      </div>
    </div>
  );
}

/** Hero with a full-bleed background video; content centred in white over a dark overlay. */
function VideoHero({ section, ctx }: { section: T; ctx: SectionContext }) {
  const d = section.data;
  const v = d.backgroundVideo!;
  const phone = ctx.settings.contact.phone;
  return (
    <section className="relative isolate flex min-h-[640px] flex-col justify-center overflow-hidden pb-8 pt-16 text-white md:min-h-[min(56.25vw,880px)] md:pt-24">
      <HeroVideo url={v.url} mobileUrl={v.mobileUrl} poster={v.poster} />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(8_47_48/0.82)_0%,rgb(19_78_74/0.62)_45%,rgb(17_24_33/0.88)_100%)]" />
      <div className="container-site">
        <div className="animate-fade-up mx-auto flex max-w-4xl flex-col items-center text-center">
          {d.eyebrow && (
            <p className="mb-5 inline-flex rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-[0.8rem] font-medium text-white backdrop-blur">{d.eyebrow}</p>
          )}
          <h1 className="solid-accent text-[clamp(2.1rem,4.8vw,3.6rem)] font-bold leading-[1.12] !text-white [&_.accent]:!text-accent">
            <Accent text={d.title} />
          </h1>
          <p className="mt-5 max-w-2xl text-[1.08rem] leading-relaxed text-white/85"><LinkedText text={d.description} tone="dark" /></p>
          {d.highlights && d.highlights.length > 0 && (
            <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2">
              {d.highlights.map((h) => (
                <li key={h} className="flex items-center gap-2 text-[0.93rem] text-white/90">
                  <CheckCircle2 className="size-[18px] text-accent" aria-hidden="true" /> {h}
                </li>
              ))}
            </ul>
          )}
          {d.urlForm?.enabled && (
            <div className="mt-8 flex w-full justify-center">
              <HeroUrlForm placeholder={d.urlForm.placeholder || "yourwebsite.com"} buttonLabel={d.urlForm.buttonLabel || "Show Me What I'm Missing"} targetPage={d.urlForm.targetPage || "/get-started"} />
            </div>
          )}
          {d.ctas.length > 0 && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {d.ctas.map((c) => <CtaButton key={c.label} cta={c} size="lg" whatsappHref={ctx.whatsappHref} arrow={c.variant === "primary"} />)}
            </div>
          )}
          {d.note && (
            <p className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-sm text-white/80">
              <Clock className="size-4" aria-hidden="true" />
              {d.urlForm?.enabled && phone && (
                <>or call <a href={`tel:${phone.replace(/s/g, "")}`} className="font-semibold text-white underline underline-offset-4">{phone}</a> ·</>
              )}{" "}
              {d.note}
            </p>
          )}
        </div>
        {d.stats && d.stats.length > 0 && <HeroStatsBar items={d.stats} />}
      </div>
    </section>
  );
}

/** Glass stats bar over the hero video: big white numbers with the "+"/"%" suffix in brand orange. */
function HeroStatsBar({ items }: { items: { value: string; label: string }[] }) {
  return (
    // Brand styling: teal glass panel, teal→orange accent line, mono numbers like the site's other stats.
    <div className="animate-fade-up relative mx-auto mt-12 max-w-6xl overflow-hidden rounded-[var(--radius-card)] border border-primary/40 bg-primary-dark/60 shadow-[0_24px_60px_-24px_rgb(8_47_48/0.9)] backdrop-blur-md [animation-delay:200ms] md:mt-16">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-primary via-primary to-accent" />
      <dl className="grid grid-cols-2 md:flex md:divide-x md:divide-white/15 [&>*:last-child:nth-child(odd)]:col-span-2">
        {items.map((s) => {
          const [, num, suffix] = s.value.match(/^(.*?)([+%×x]*)$/) ?? [s.value, s.value, ""];
          return (
            <div key={s.label} className="group flex flex-1 flex-col items-center justify-center px-4 py-5 text-center transition-colors hover:bg-white/5 md:py-6">
              <dt className="sr-only">{s.label}</dt>
              <dd className="font-mono text-[1.75rem] font-medium leading-none tracking-tight text-white md:text-[2.1rem]">
                {num}
                {suffix && <span className="text-secondary">{suffix}</span>}
              </dd>
              <dd className="mt-2 text-[0.8rem] font-medium uppercase tracking-[0.08em] text-primary-soft/85">{s.label}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
