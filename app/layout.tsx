import type { Metadata } from "next";
import Script from "next/script";
import { Instrument_Serif, JetBrains_Mono, Poppins } from "next/font/google";
import { getSettings } from "@/lib/content/repository";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});
const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});
const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const rawTemplate = s.seoDefaults.titleTemplate?.trim() || "%s | Best SEO Service Provider";
  const titleTemplate = rawTemplate.includes("%s") ? rawTemplate : `%s | ${rawTemplate}`;
  const gscTokens = (s.analytics.gscVerification ?? "")
    .split(/[\n,]+/)
    .map((part) => part.match(/content=["']([^"']+)["']/i)?.[1]?.trim() || part.trim())
    .filter(Boolean);
  const gscVerification = gscTokens.length === 1 ? gscTokens[0] : gscTokens.length > 1 ? gscTokens : undefined;
  return {
    metadataBase: new URL(s.general.siteUrl),
    title: { default: s.seoDefaults.defaultTitle, template: titleTemplate },
    description: s.seoDefaults.defaultDescription,
    applicationName: s.general.siteName,
    icons: s.general.favicon ? { icon: s.general.favicon } : undefined,
    verification: gscVerification ? { google: gscVerification } : undefined,
    openGraph: { siteName: s.general.siteName, type: "website" },
  };
}

const HEX = /^#[0-9a-f]{3,8}$/i;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const s = await getSettings();
  const b = s.branding;
  // Admin-editable brand colours → CSS variables (values validated as hex to prevent CSS injection).
  const vars = (
    [
      ["--brand-primary", b.primary],
      ["--brand-primary-dark", b.primaryDark],
      ["--brand-accent", b.accent],
      ["--brand-accent-hover", b.accentHover],
      ["--brand-secondary", b.secondary],
      ["--brand-dark", b.dark],
    ] as const
  )
    .filter(([, v]) => HEX.test(v))
    .map(([k, v]) => `${k}:${v}`)
    .join(";");
  const ga = s.analytics.gaMeasurementId && /^G-[A-Z0-9]+$/.test(s.analytics.gaMeasurementId) ? s.analytics.gaMeasurementId : null;

  return (
    <html lang="en" className={`${poppins.variable} ${instrument.variable} ${jetbrains.variable}`}>
      <head>
        <style>{`:root{${vars}}`}</style>
      </head>
      <body className="flex min-h-screen flex-col">
        {children}
        {ga && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
