import type { Field } from "./fields";

/** website_settings key → form schema. The keys match lib/content/mappers SETTINGS_KEY_MAP. */
export const SETTINGS_SCHEMAS: Record<string, { title: string; description?: string; fields: Field[]; permission: string }> = {
  general: {
    title: "General",
    permission: "settings.manage",
    fields: [
      { name: "siteName", label: "Website name", type: "text" },
      { name: "tagline", label: "Tagline", type: "text" },
      { name: "siteUrl", label: "Website URL (canonical base)", type: "url", help: "Overridden by NEXT_PUBLIC_SITE_URL on the server if set." },
      { name: "logo", label: "Logo (leave empty for the built-in wordmark)", type: "image" },
      { name: "favicon", label: "Favicon URL", type: "url" },
    ],
  },
  branding: {
    title: "Brand colours",
    description: "Applied to the whole public website immediately after saving.",
    permission: "settings.manage",
    fields: [
      { name: "primary", label: "Primary (teal)", type: "color" },
      { name: "primaryDark", label: "Primary dark", type: "color" },
      { name: "accent", label: "Accent (CTA orange)", type: "color" },
      { name: "accentHover", label: "Accent hover", type: "color" },
      { name: "secondary", label: "Secondary (amber)", type: "color" },
      { name: "dark", label: "Dark (footer)", type: "color" },
    ],
  },
  contact: {
    title: "Contact information",
    permission: "settings.manage",
    fields: [
      { name: "email", label: "Contact email", type: "text" },
      { name: "phone", label: "Contact phone", type: "text" },
      { name: "phoneAlt", label: "Alternate phone", type: "text" },
      { name: "address", label: "Address", type: "textarea" },
      { name: "hours", label: "Business hours", type: "text" },
    ],
  },
  analytics: {
    title: "Analytics & verification",
    permission: "settings.manage",
    fields: [
      { name: "gaMeasurementId", label: "Google Analytics 4 Measurement ID", type: "text", placeholder: "G-XXXXXXXXXX" },
      { name: "gscVerification", label: "Google Search Console verification code", type: "text", help: "Only the content value of the google-site-verification meta tag." },
    ],
  },
  maintenance: {
    title: "Maintenance mode",
    description: "When enabled, visitors see the maintenance page (HTTP 503). Signed-in staff can still browse the site and admin panel.",
    permission: "maintenance.toggle",
    fields: [
      { name: "enabled", label: "Enable maintenance mode", type: "boolean" },
      { name: "title", label: "Title", type: "text" },
      { name: "message", label: "Message", type: "textarea" },
    ],
  },
  top_bar: {
    title: "Top bar",
    description: "The thin bar above the header. An active “top bar” offer replaces this text automatically.",
    permission: "settings.manage",
    fields: [
      { name: "enabled", label: "Show top bar", type: "boolean" },
      { name: "text", label: "Text", type: "text" },
    ],
  },
  header_ctas: {
    title: "Header buttons",
    permission: "settings.manage",
    fields: [{ name: "items", label: "Buttons", type: "list", itemLabel: "Button", fields: [
      { name: "label", label: "Text", type: "text" },
      { name: "url", label: "Link", type: "url" },
      { name: "variant", label: "Style", type: "select", options: [{ value: "primary", label: "Primary" }, { value: "outline", label: "Outline" }, { value: "secondary", label: "Secondary" }] },
    ] }],
  },
  footer: {
    title: "Footer",
    permission: "settings.manage",
    fields: [
      { name: "about", label: "About text", type: "textarea" },
      { name: "copyright", label: "Copyright line", type: "text", help: "Use {year} and {siteName} placeholders." },
    ],
  },
  whatsapp: {
    title: "WhatsApp",
    permission: "whatsapp.manage",
    fields: [
      { name: "enabled", label: "Enable WhatsApp links across the site", type: "boolean" },
      { name: "showFloatingButton", label: "Show floating WhatsApp button", type: "boolean" },
      { name: "number", label: "WhatsApp number (with country code, digits only)", type: "text", placeholder: "919876543210" },
      { name: "defaultMessage", label: "Default pre-filled message", type: "textarea" },
      { name: "pageOverrides", label: "Per-page overrides", type: "list", itemLabel: "Override", fields: [
        { name: "path", label: "Page path (e.g. /packages/ppc-packages)", type: "text" },
        { name: "number", label: "Number (optional)", type: "text" },
        { name: "message", label: "Message (optional)", type: "textarea" },
      ] },
    ],
  },
  popup: {
    title: "Website popup",
    description: "A centred popup shown to visitors after a delay (and/or when they move to leave the page). Each visitor sees it at most once per the frequency you choose.",
    permission: "settings.manage",
    fields: [
      { name: "enabled", label: "Show popup on the website", type: "boolean" },
      { name: "exitIntent", label: "Also show when the visitor moves to leave (desktop)", type: "boolean" },
      { name: "badge", label: "Small label above the title", type: "text", placeholder: "Free SEO audit" },
      { name: "title", label: "Title", type: "text", help: "Wrap words in *asterisks* to highlight them in the brand colour." },
      { name: "text", label: "Text", type: "textarea" },
      { name: "image", label: "Image (optional, shown beside the content on desktop)", type: "image" },
      { name: "content", label: "Popup content", type: "select", options: [
        { value: "form", label: "Lead form (saved in Inquiries)" },
        { value: "button", label: "Button only" },
      ] },
      { name: "submitLabel", label: "Form button text", type: "text" },
      { name: "services", label: "Form “service” options", type: "strings" },
      { name: "cta", label: "Button (used when content is “Button only”)", type: "cta" },
      { name: "delaySeconds", label: "Show after (seconds)", type: "number" },
      { name: "frequency", label: "How often per visitor", type: "select", options: [
        { value: "session", label: "Once per browser session" },
        { value: "day", label: "Once a day" },
        { value: "week", label: "Once a week" },
        { value: "always", label: "Every page view (testing only)" },
      ] },
      { name: "showOn", label: "Show on", type: "select", options: [
        { value: "all", label: "All pages" },
        { value: "home", label: "Homepage only" },
        { value: "paths", label: "Only the pages listed below" },
      ] },
      { name: "paths", label: "Pages to show on (when “Only the pages listed”)", type: "strings", placeholder: "/services/seo\n/blog/*", help: "End a path with /* to include every page under it." },
      { name: "excludePaths", label: "Never show on these pages", type: "strings", placeholder: "/contact", help: "End a path with /* to exclude every page under it." },
    ],
  },
  seo_defaults: {
    title: "Default SEO",
    description: "Used when a page doesn't set its own values.",
    permission: "seo_settings.manage",
    fields: [
      { name: "titleTemplate", label: "Title template", type: "text", help: "%s is replaced with the page title, e.g. “%s | bestseoserviceprovider”." },
      { name: "defaultTitle", label: "Default title", type: "text" },
      { name: "defaultDescription", label: "Default meta description", type: "textarea" },
      { name: "ogImage", label: "Default social share image URL", type: "url" },
    ],
  },
};

/** header_ctas is stored as an array; the form edits { items: [...] }. */
export const ARRAY_KEYS = new Set(["header_ctas"]);
