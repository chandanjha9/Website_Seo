import Image from "next/image";
import { Clock, Mail, MapPin, Phone, Tag } from "lucide-react";
import type { BlogFeedSection, ContactFormSection, OffersSection, ToolsSection } from "@/lib/content/types";
import { getActiveOffers, getCategories, getPosts, getTools } from "@/lib/content/repository";
import { CtaButton } from "@/components/ui/CtaButton";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { PostCard } from "@/components/blog/PostCard";
import { ToolCard } from "@/components/tools/ToolCard";
import { ContactForm } from "@/components/forms/ContactForm";
import { SectionHeading, SectionShell, type SectionContext } from "./shared";

/** Shows active, in-window offers. Renders nothing when there are none. */
export async function OffersBlock({ section, ctx }: { section: OffersSection; ctx: SectionContext }) {
  const offers = await getActiveOffers("homepage_section");
  if (offers.length === 0) return null;
  return (
    <SectionShell style={section.style}>
      <div data-stagger className="grid gap-5">
        {offers.map((o) => (
          <article key={o.id} className="relative flex flex-col items-start gap-5 overflow-hidden rounded-[var(--radius-card)] bg-[radial-gradient(70%_120%_at_100%_0%,color-mix(in_srgb,var(--color-secondary)_30%,transparent),transparent_60%),linear-gradient(120deg,var(--color-primary-dark),var(--color-primary))] p-7 text-white shadow-[var(--shadow-card-hover)] md:flex-row md:items-center md:justify-between md:p-9">
            {o.banner && <Image src={o.banner.url} alt={o.banner.alt} fill className="object-cover opacity-20" sizes="100vw" />}
            <div className="relative">
              <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
                <Tag className="size-3.5" aria-hidden="true" /> Limited-time offer
              </p>
              <h2 className="text-2xl text-white md:text-[1.7rem]">{o.title}</h2>
              <p className="mt-2 max-w-2xl text-white/85">{o.description}</p>
            </div>
            {o.cta && <CtaButton cta={o.cta} whatsappHref={ctx.whatsappHref} className="relative shrink-0" size="lg" />}
          </article>
        ))}
      </div>
    </SectionShell>
  );
}

export async function ToolsBlock({ section, ctx }: { section: ToolsSection; ctx: SectionContext }) {
  const d = section.data;
  const tools = (await getTools()).slice(0, d.limit ?? 6);
  return (
    <SectionShell style={section.style}>
      <SectionHeading heading={d} />
      <div data-stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {tools.map((t) => <ToolCard key={t.key} tool={t} />)}
      </div>
      {d.cta && (
        <div className="mt-10 text-center">
          <CtaButton cta={d.cta} whatsappHref={ctx.whatsappHref} arrow />
        </div>
      )}
    </SectionShell>
  );
}

export async function BlogFeedBlock({ section, ctx }: { section: BlogFeedSection; ctx: SectionContext }) {
  const d = section.data;
  const [{ items }, categories] = await Promise.all([
    getPosts({ perPage: d.limit ?? 3, featuredOnly: d.featuredOnly }),
    getCategories(),
  ]);
  if (items.length === 0) return null;
  return (
    <SectionShell style={section.style}>
      <SectionHeading heading={d} />
      <div data-stagger className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => <PostCard key={p.id} post={p} category={categories.find((c) => c.id === p.categoryId)} />)}
      </div>
      {d.cta && (
        <div className="mt-10 text-center">
          <CtaButton cta={d.cta} whatsappHref={ctx.whatsappHref} arrow />
        </div>
      )}
    </SectionShell>
  );
}

export function ContactFormBlock({ section, ctx }: { section: ContactFormSection; ctx: SectionContext }) {
  const d = section.data;
  const c = ctx.settings.contact;
  return (
    <SectionShell style={section.style}>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <SectionHeading heading={d} align="left" className="mb-8" />
          {d.showContactDetails && (
            <ul className="space-y-4">
              <li className="flex gap-3"><Phone className="mt-0.5 size-5 text-primary" aria-hidden="true" /><a href={`tel:${c.phone.replace(/\s/g, "")}`} className="font-medium text-ink">{c.phone}</a></li>
              <li className="flex gap-3"><Mail className="mt-0.5 size-5 text-primary" aria-hidden="true" /><a href={`mailto:${c.email}`} className="font-medium text-ink">{c.email}</a></li>
              <li className="flex gap-3"><MapPin className="mt-0.5 size-5 text-primary" aria-hidden="true" /><span>{c.address}</span></li>
              {c.hours && <li className="flex gap-3"><Clock className="mt-0.5 size-5 text-primary" aria-hidden="true" /><span>{c.hours}</span></li>}
              {ctx.whatsappHref && (
                <li>
                  <a href={ctx.whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-fx inline-flex items-center gap-2 rounded-xl bg-whatsapp px-5 py-3 font-semibold text-white shadow-[0_10px_24px_-12px_rgb(37_211_102)]">
                    <BrandIcon platform="whatsapp" className="size-5" /> Chat on WhatsApp
                  </a>
                </li>
              )}
            </ul>
          )}
        </div>
        <div className="rounded-[var(--radius-card)] border border-line bg-white p-6 shadow-[var(--shadow-card-hover)] md:p-8">
          <ContactForm services={d.services} sourcePage={ctx.pathname} />
        </div>
      </div>
    </SectionShell>
  );
}
