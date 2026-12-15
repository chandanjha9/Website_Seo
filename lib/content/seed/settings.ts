import type { NavigationMenu, SocialLink, WebsiteSettings } from "../types";

/** Placeholder brand — every value here is editable in Admin → Website Settings (Phase 4/5). */
export const seedSettings: WebsiteSettings = {
  general: {
    siteName: "bestseoserviceprovider",
    tagline: "SEO & Digital Marketing Agency",
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    logo: { url: "/images/logo.png", alt: "bestseoserviceprovider", width: 988, height: 199 },
    favicon: "/images/favicon.png",
  },
  branding: {
    primary: "#1ea8aa",
    primaryDark: "#2a7366",
    accent: "#f55925",
    accentHover: "#ff7a55",
    secondary: "#ffa800",
    dark: "#262d37",
  },
  contact: {
    email: "hello@example.com",
    phone: "+91 00000 00000",
    address: "Your office address, City, Country",
    hours: "Mon – Sat, 9:30 AM – 6:30 PM",
  },
  whatsapp: {
    enabled: true,
    number: "910000000000",
    defaultMessage: "Hi! I'd like to know more about your SEO services.",
    showFloatingButton: true,
    pageOverrides: [
      {
        path: "/packages/ppc-packages",
        message: "Hi! I'm interested in your PPC packages.",
      },
    ],
  },
  topBar: {
    enabled: false,
    text: "Get a free SEO audit of your website — results within 1 business day",
  },
  headerCtas: [
    { label: "Free Consultation", url: "/free-consultation", variant: "primary" },
  ],
  footer: {
    about:
      "We help businesses get found on Google, AI search and everywhere their customers look — with transparent SEO, paid media and content that drives real leads.",
    copyright: "© {year} {siteName}. All rights reserved.",
  },
  seoDefaults: {
    titleTemplate: "%s | bestseoserviceprovider",
    defaultTitle: "bestseoserviceprovider — SEO & Digital Marketing Agency",
    defaultDescription:
      "Result-driven SEO, PPC, AI search optimisation and digital marketing services, plus free SEO tools for every website owner.",
    ogImage: null,
  },
  analytics: {
    gaMeasurementId: null,
    gscVerification: null,
  },
  maintenance: {
    enabled: false,
    title: "We'll be right back",
    message: "Our website is getting a quick upgrade. Please check back shortly.",
  },
  popup: {
    enabled: true,
    badge: "Free SEO audit",
    title: "Find out what's holding your *rankings* back",
    text: "Share a few details and our team will send you a personalised SEO audit with quick wins — free, within 1 business day.",
    image: null,
    content: "form",
    services: ["SEO Services", "AI SEO / GEO", "Local SEO", "PPC Management", "Social Media Marketing", "Web Design", "Other"],
    submitLabel: "Get my free audit",
    cta: { label: "Book a free consultation", url: "/free-consultation", variant: "primary" },
    delaySeconds: 8,
    exitIntent: true,
    showOn: "all",
    paths: [],
    excludePaths: ["/contact", "/get-started", "/free-consultation", "/privacy-policy", "/terms-and-conditions"],
    frequency: "day",
  },
};

export const seedMenus: NavigationMenu[] = [
  {
    location: "header",
    isEnabled: true,
    items: [
      {
        label: "Who We Are",
        url: "/about",
        children: [
          {
            label: "Company",
            url: "/about",
            children: [
              { label: "About Us", url: "/about", description: "Our story, team and values" },
              { label: "Why Choose Us", url: "/why-choose-us", description: "What makes us different" },
              { label: "Our Process", url: "/our-process", description: "How we deliver results" },
            ],
          },
        ],
      },
      {
        label: "SEO Services",
        url: "/services/seo",
        children: [
          {
            label: "Organic SEO",
            url: "/services/seo",
            children: [
              { label: "SEO Services", url: "/services/seo" },
              { label: "Local SEO", url: "/services/local-seo" },
              { label: "Technical SEO Audit", url: "/services/technical-seo" },
              { label: "E-commerce SEO", url: "/services/ecommerce-seo" },
            ],
          },
          {
            label: "AI Search",
            url: "/services/ai-seo",
            children: [
              { label: "AI SEO / GEO", url: "/services/ai-seo" },
              { label: "AI Visibility Audit", url: "/tools/ai-visibility-checker" },
            ],
          },
          {
            label: "Packages",
            url: "/packages/seo-packages",
            children: [
              { label: "SEO Packages", url: "/packages/seo-packages" },
              { label: "PPC Packages", url: "/packages/ppc-packages" },
            ],
          },
        ],
      },
      {
        label: "Digital Marketing",
        url: "/services/ppc",
        children: [
          {
            label: "Paid Media",
            url: "/services/ppc",
            children: [
              { label: "PPC Management", url: "/services/ppc" },
              { label: "Social Media Marketing", url: "/services/social-media" },
            ],
          },
          {
            label: "Content & Web",
            url: "/services/content-marketing",
            children: [
              { label: "Content Marketing", url: "/services/content-marketing" },
              { label: "Web Design", url: "/services/web-design" },
            ],
          },
        ],
      },
      {
        label: "Resources",
        url: "/blog",
        children: [
          {
            label: "Learn",
            url: "/blog",
            children: [
              { label: "Blog", url: "/blog", description: "SEO & marketing insights" },
              { label: "Free SEO Tools", url: "/tools", description: "18 tools for your website" },
            ],
          },
        ],
      },
      { label: "Contact", url: "/contact" },
    ],
  },
  {
    location: "footer",
    isEnabled: true,
    items: [
      {
        label: "Company",
        url: "/about",
        children: [
          { label: "About Us", url: "/about" },
          { label: "Why Choose Us", url: "/why-choose-us" },
          { label: "Contact", url: "/contact" },
          { label: "Free Consultation", url: "/free-consultation" },
        ],
      },
      {
        label: "Services",
        url: "/services/seo",
        children: [
          { label: "SEO Services", url: "/services/seo" },
          { label: "AI SEO", url: "/services/ai-seo" },
          { label: "PPC Management", url: "/services/ppc" },
          { label: "Local SEO", url: "/services/local-seo" },
        ],
      },
      {
        label: "Resources",
        url: "/blog",
        children: [
          { label: "Blog", url: "/blog" },
          { label: "Free SEO Tools", url: "/tools" },
          { label: "SEO Packages", url: "/packages/seo-packages" },
          { label: "PPC Packages", url: "/packages/ppc-packages" },
        ],
      },
    ],
  },
  {
    location: "legal",
    isEnabled: true,
    items: [
      { label: "Privacy Policy", url: "/privacy-policy" },
      { label: "Terms & Conditions", url: "/terms-and-conditions" },
      { label: "Sitemap", url: "/sitemap.xml" },
    ],
  },
];

export const seedSocialLinks: SocialLink[] = [
  { id: "s1", platform: "facebook", label: "Facebook", url: "https://facebook.com/", showIn: ["footer"], isEnabled: true, sortOrder: 1 },
  { id: "s2", platform: "instagram", label: "Instagram", url: "https://instagram.com/", showIn: ["footer"], isEnabled: true, sortOrder: 2 },
  { id: "s3", platform: "linkedin", label: "LinkedIn", url: "https://linkedin.com/", showIn: ["footer"], isEnabled: true, sortOrder: 3 },
  { id: "s4", platform: "youtube", label: "YouTube", url: "https://youtube.com/", showIn: ["footer"], isEnabled: true, sortOrder: 4 },
  { id: "s5", platform: "x", label: "X", url: "https://x.com/", showIn: ["footer"], isEnabled: true, sortOrder: 5 },
];
