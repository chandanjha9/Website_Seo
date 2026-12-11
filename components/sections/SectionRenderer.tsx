import type { PageSection } from "@/lib/content/types";
import type { SectionContext } from "./shared";
import { HeroSection } from "./HeroSection";
import {
  CardGridBlock, CaseStudiesBlock, CtaBlock, FaqBlock, PricingBlock, PricingTableBlock,
  ProcessBlock, RichTextBlock, StatsBlock, TestimonialsBlock, TrustStripBlock,
} from "./ContentSections";
import { BlogFeedBlock, ContactFormBlock, OffersBlock, ToolsBlock } from "./DynamicSections";
import { ProjectFormBlock } from "./ProjectFormSection";
import { LogoCarouselBlock } from "./LogoCarousel";

/** Renders CMS sections in their configured order. Unknown types are skipped safely. */
export function SectionRenderer({ sections, ctx }: { sections: PageSection[]; ctx: SectionContext }) {
  return (
    <>
      {sections.map((s) => {
        switch (s.type) {
          case "hero": return <HeroSection key={s.id} section={s} ctx={ctx} />;
          case "stats": return <StatsBlock key={s.id} section={s} />;
          case "trust_strip": return <TrustStripBlock key={s.id} section={s} />;
          case "card_grid": return <CardGridBlock key={s.id} section={s} />;
          case "pricing": return <PricingBlock key={s.id} section={s} ctx={ctx} />;
          case "pricing_table": return <PricingTableBlock key={s.id} section={s} ctx={ctx} />;
          case "process": return <ProcessBlock key={s.id} section={s} />;
          case "testimonials": return <TestimonialsBlock key={s.id} section={s} ctx={ctx} />;
          case "case_studies": return <CaseStudiesBlock key={s.id} section={s} />;
          case "faq": return <FaqBlock key={s.id} section={s} />;
          case "cta": return <CtaBlock key={s.id} section={s} ctx={ctx} />;
          case "rich_text": return <RichTextBlock key={s.id} section={s} />;
          case "tools": return <ToolsBlock key={s.id} section={s} ctx={ctx} />;
          case "offers": return <OffersBlock key={s.id} section={s} ctx={ctx} />;
          case "blog_feed": return <BlogFeedBlock key={s.id} section={s} ctx={ctx} />;
          case "contact_form": return <ContactFormBlock key={s.id} section={s} ctx={ctx} />;
          case "project_form": return <ProjectFormBlock key={s.id} section={s} ctx={ctx} />;
          case "logo_carousel": return <LogoCarouselBlock key={s.id} section={s} />;
          default: return null;
        }
      })}
    </>
  );
}
