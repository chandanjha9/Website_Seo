"use client";

import { usePathname } from "next/navigation";
import type { WebsiteSettings } from "@/lib/content/types";
import { whatsappLink } from "@/lib/utils";
import { BrandIcon } from "@/components/ui/BrandIcon";

/** Floating WhatsApp button; respects visibility setting and per-page number/message overrides. */
export function WhatsAppFloat({ whatsapp }: { whatsapp: WebsiteSettings["whatsapp"] }) {
  const pathname = usePathname();
  if (!whatsapp.showFloatingButton) return null;
  const href = whatsappLink(whatsapp, { path: pathname });
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="group fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-whatsapp p-3.5 text-white shadow-[0_10px_30px_-8px_rgb(37_211_102/0.7)] transition-transform hover:scale-105"
    >
      <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-whatsapp/40 motion-reduce:hidden" />
      <BrandIcon platform="whatsapp" className="size-7" />
      <span className="hidden pr-1 text-sm font-semibold sm:group-hover:inline">Chat with us</span>
    </a>
  );
}
