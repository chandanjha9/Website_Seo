import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppFloat } from "@/components/layout/WhatsAppFloat";
import { SitePopup } from "@/components/layout/SitePopup";
import { Interactions } from "@/components/layout/Interactions";
import { whatsappLink } from "@/lib/utils";
import { getSettings } from "@/lib/content/repository";

/**
 * Public site shell — no authentication anywhere in this tree.
 * Maintenance mode is enforced in proxy.ts (HTTP 503, signed-in staff bypass).
 */
export default async function PublicLayout({ children }: LayoutProps<"/">) {
  const settings = await getSettings();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
      <WhatsAppFloat whatsapp={settings.whatsapp} />
      <Interactions />
      {settings.popup && <SitePopup settings={settings.popup} whatsappHref={whatsappLink(settings.whatsapp)} />}
    </>
  );
}
