import type { CtaSection, LogoCarouselSection, Page, PageSection, PricingTableSection } from "../types";

const NOW = "2026-12-10T00:00:00.000Z";
let sid = 0;
const id = () => `sec_${++sid}`;

/* Shared placeholder blocks. Testimonials / case studies are clearly-marked SAMPLES
 * to be replaced by real client content from the admin panel. */
const sampleTestimonials: PageSection = {
  id: id(),
  type: "testimonials",
  isEnabled: true,
  sortOrder: 0,
  style: { background: "surface" },
  data: {
    eyebrow: "Client Feedback",
    title: "What our clients *say*",
    subtitle: "Sample testimonials — replace with real client reviews from the admin panel.",
    items: [
      { quote: "Organic leads doubled within six months, and the monthly reports actually make sense to our team.", name: "Client Name", role: "Founder, Sample Company", rating: 5 },
      { quote: "They fixed technical issues our previous agency missed for years. Rankings followed quickly.", name: "Client Name", role: "Marketing Head, Sample Brand", rating: 5 },
      { quote: "Transparent pricing, fast communication and a clear plan. Exactly what we needed.", name: "Client Name", role: "Director, Sample Store", rating: 5 },
    ],
  },
};


/** Homepage pricing extras: yearly toggle + comparison table (columns follow the plan order: SEO, PPC, AI SEO, Digital Marketing). */
export const PRICING_EXTRAS = {
  yearlyMonthsFree: 2,
  compare: [
    { group: "Strategy & Research", rows: [
      { feature: "Keyword research & mapping", values: ["yes", "yes", "yes", "yes"] },
      { feature: "Competitor analysis", values: ["yes", "yes", "yes", "yes"] },
      { feature: "AI visibility audit", values: ["no", "no", "yes", "no"] },
    ] },
    { group: "On-page & Technical", rows: [
      { feature: "On-page optimisation", values: ["yes", "no", "yes", "yes"] },
      { feature: "Technical SEO fixes", values: ["yes", "no", "yes", "yes"] },
      { feature: "Entity & schema markup", values: ["Basic", "no", "yes", "Basic"] },
      { feature: "Landing page CRO", values: ["no", "no", "no", "yes"] },
    ] },
    { group: "Campaigns & Content", rows: [
      { feature: "Ad campaign setup & management", values: ["no", "yes", "no", "yes"] },
      { feature: "Ad copy & A/B testing", values: ["no", "yes", "no", "yes"] },
      { feature: "Answer-ready content", values: ["no", "no", "yes", "no"] },
      { feature: "Social media & content calendar", values: ["no", "no", "no", "yes"] },
    ] },
    { group: "Reporting & Support", rows: [
      { feature: "Monthly reporting", values: ["yes", "yes", "yes", "yes"] },
      { feature: "Conversion tracking", values: ["Basic", "yes", "Basic", "yes"] },
      { feature: "LLM mention tracking", values: ["no", "no", "yes", "no"] },
      { feature: "Dedicated strategist", values: ["no", "no", "no", "yes"] },
    ] },
  ],
};

/** Homepage client logo carousel. SAMPLE brands (invented names, marked "Sample") until real clients are added. */
export const LOGO_CAROUSEL_DATA: LogoCarouselSection["data"] = {
  eyebrow: "Our clients",
  title: "Smart marketing for *mid-size* businesses",
  subtitle: "SEO, AI search, paid ads and content for growing brands that have outgrown freelancers but don't need a giant agency. Sample brands shown — replace them with your real clients in the admin panel.",
  items: [
    { name: "Verdant", place: "Pune", industry: "Organic food", mark: "leaf", color: "#3f8f4e", typeStyle: "serif", quote: "Our product pages now rank for the searches that actually turn into orders.", author: "Founder", statValue: "+164%", statLabel: "organic orders", sample: true },
    { name: "Kilnworks", place: "Jaipur", industry: "Ceramics", mark: "flame", color: "#c2562f", typeStyle: "sans-caps", quote: "Instagram and Google Shopping finally work as one channel instead of two.", author: "Co-founder", statValue: "3.8×", statLabel: "return on ad spend", sample: true },
    { name: "Northpeak", place: "Dehradun", industry: "Travel", mark: "mountain", color: "#2f6fa8", typeStyle: "sans-heavy", quote: "Our trek guides get quoted in AI answers, and bookings followed.", author: "Marketing Head", statValue: "+92%", statLabel: "enquiries", sample: true },
    { name: "Brightbyte", place: "Bengaluru", industry: "B2B SaaS", mark: "cpu", color: "#6b4fd8", typeStyle: "mono", quote: "Demo requests from search doubled without raising the ad budget.", author: "Head of Growth", statValue: "2.1×", statLabel: "demo requests", sample: true },
    { name: "Saffron", place: "Lucknow", industry: "Restaurants", mark: "utensils", color: "#d9822b", typeStyle: "serif-italic", quote: "All three outlets now show in the map pack for “dinner near me”.", author: "Owner", statValue: "+210%", statLabel: "calls from Maps", sample: true },
    { name: "Pawsome", place: "Chandigarh", industry: "Pet clinic", mark: "paw", color: "#c94f7c", typeStyle: "sans-light", quote: "We stopped relying on walk-ins — appointments now come from Google.", author: "Clinic Manager", statValue: "+138%", statLabel: "online bookings", sample: true },
    { name: "Ironleaf", place: "Mumbai", industry: "Gyms", mark: "dumbbell", color: "#1f8a8a", typeStyle: "sans-heavy", quote: "Local landing pages for each branch filled our trial classes.", author: "Operations Lead", statValue: "-41%", statLabel: "cost per lead", sample: true },
    { name: "Harbour", place: "Kochi", industry: "Dental", mark: "smile", color: "#2a9d8f", typeStyle: "serif", quote: "Reviews, Maps and a faster website brought in new patients every week.", author: "Practice Owner", statValue: "+87%", statLabel: "new patients", sample: true },
    { name: "Loomline", place: "Surat", industry: "Textiles", mark: "shirt", color: "#a23b5c", typeStyle: "sans-caps", quote: "Wholesale buyers now find us before they find the big marketplaces.", author: "Director", statValue: "+120%", statLabel: "B2B leads", sample: true },
    { name: "Cedar & Co", place: "Gurugram", industry: "Interiors", mark: "sofa", color: "#8a5a2b", typeStyle: "serif-italic", quote: "Project galleries rank for every locality we work in.", author: "Principal Designer", statValue: "Top 3", statLabel: "for 40+ keywords", sample: true },
    { name: "Swiftcart", place: "Hyderabad", industry: "Grocery", mark: "basket", color: "#e0662c", typeStyle: "sans-heavy", quote: "Search, social and email now tell one story — and repeat orders show it.", author: "Growth Manager", statValue: "+56%", statLabel: "repeat orders", sample: true },
    { name: "Clearwave", place: "Ahmedabad", industry: "Solar", mark: "sun", color: "#e6a417", typeStyle: "mono", quote: "Qualified rooftop enquiries instead of random form fills.", author: "Sales Head", statValue: "+73%", statLabel: "qualified leads", sample: true },
    { name: "Brewbay", place: "Coorg", industry: "Coffee", mark: "coffee", color: "#6f4e37", typeStyle: "serif", quote: "Our D2C store outsells the marketplaces for the first time.", author: "Founder", statValue: "+148%", statLabel: "D2C revenue", sample: true },
    { name: "Medisure", place: "Nagpur", industry: "Diagnostics", mark: "stethoscope", color: "#2f7bc4", typeStyle: "sans-light", quote: "Test pages for every city bring patients straight to our booking form.", author: "Marketing Manager", statValue: "+95%", statLabel: "home-test bookings", sample: true },
    { name: "Riverstone", place: "Noida", industry: "Real estate", mark: "building", color: "#3d5a80", typeStyle: "sans-caps", quote: "Site-visit bookings rose while our cost per lead went down.", author: "Sales Director", statValue: "-38%", statLabel: "cost per lead", sample: true },
    { name: "Scholarly", place: "Indore", industry: "Education", mark: "graduation", color: "#5b3fa3", typeStyle: "serif-italic", quote: "Course pages rank on Google and get cited by ChatGPT.", author: "Admissions Head", statValue: "+2,400", statLabel: "applications", sample: true },
    { name: "Gearhaus", place: "Chennai", industry: "Car service", mark: "wrench", color: "#4a4e69", typeStyle: "mono", quote: "Each workshop gets its own Google profile that actually brings calls.", author: "Owner", statValue: "+160%", statLabel: "service calls", sample: true },
    { name: "Bloomday", place: "Kolkata", industry: "Florist", mark: "flower", color: "#d1477a", typeStyle: "serif", quote: "Festival campaigns are planned months ahead now, not the night before.", author: "Founder", statValue: "4.6×", statLabel: "festive ROAS", sample: true },
    { name: "Quillpress", place: "Mysuru", industry: "Publishing", mark: "feather", color: "#1d6f63", typeStyle: "serif-italic", quote: "Author pages and schema made our catalogue easy for Google to understand.", author: "Publisher", statValue: "+82%", statLabel: "organic sessions", sample: true },
    { name: "Voltline", place: "Pune", industry: "Electric vehicles", mark: "zap", color: "#2bb673", typeStyle: "sans-heavy", quote: "Test-ride bookings come from search, not just showroom footfall.", author: "Marketing Lead", statValue: "+118%", statLabel: "test rides", sample: true },
    { name: "Trailhead", place: "Manali", industry: "Outdoor gear", mark: "tent", color: "#557a2f", typeStyle: "sans-caps", quote: "Seasonal SEO means we are ready before the rush, every year.", author: "Owner", statValue: "+67%", statLabel: "season revenue", sample: true },
    { name: "Goldgrain", place: "Amritsar", industry: "Bakery", mark: "wheat", color: "#c58b1b", typeStyle: "serif", quote: "Custom cake orders through the website are now our biggest channel.", author: "Co-owner", statValue: "+190%", statLabel: "online orders", sample: true },
    { name: "Shieldwise", place: "Delhi", industry: "Insurance", mark: "shield", color: "#2b4c7e", typeStyle: "sans-light", quote: "Comparison pages win high-intent searches the aggregators used to own.", author: "Digital Head", statValue: "+64%", statLabel: "policy leads", sample: true },
    { name: "Craftnest", place: "Jodhpur", industry: "Furniture", mark: "hammer", color: "#9c5b2e", typeStyle: "mono", quote: "Export buyers find our catalogue in Google and in AI shopping answers.", author: "Export Manager", statValue: "+3.2×", statLabel: "export enquiries", sample: true },
  ],
};

/** Homepage "talk to a strategist" card (CTA section, team layout). Names are role placeholders until real team members are added. */
export const TEAM_CTA_DATA: CtaSection["data"] = {
  layout: "team",
  title: "Talk to our senior strategists *directly*",
  text: "Start a quick WhatsApp conversation and get answers without forms, delays or unnecessary calls.",
  ctas: [],
  points: ["Discuss your business goals", "Get personalised recommendations", "Understand what to prioritise next", "Turn ideas into clear, actionable steps"],
  meta: [{ value: "10+", label: "years" }, { value: "500+", label: "projects" }, { value: "24h", label: "response time" }],
  hours: { from: "09:30", to: "18:30", days: "mon-sat" },
  team: [
    { name: "SEO Strategist", role: "Organic growth", replyTime: "replies in minutes", message: "Hi, I'd like to talk to your SEO strategist about my website." },
    { name: "Paid Ads Lead", role: "Google & Meta ads", replyTime: "replies in minutes", message: "Hi, I'd like to talk to your paid ads lead about my campaigns." },
    { name: "AI Search Specialist", role: "AI SEO / GEO", replyTime: "usually replies within 10 min", message: "Hi, I'd like to know how my brand can show up in AI answers." },
  ],
  call: { title: "Prefer a call? Book a free 30-min strategy session", text: "Pick any slot that works for you, no obligation.", cta: { label: "Pick a time", url: "/free-consultation", variant: "primary" } },
};

/** Homepage review wall. SAMPLE reviews: no real names, no dates and no verified ticks until real reviews are entered. */
export const REVIEW_WALL_DATA = {
  layout: "wall" as const,
  eyebrow: "Client reviews",
  title: "Brands that used to be *invisible* on Google",
  subtitle: "Sample reviews. Replace them with real client reviews in Admin → Homepage → Testimonials.",
  cta: { label: "Book a free strategy call", url: "/free-consultation", variant: "primary" as const },
  items: [
    { quote: "We were stuck on page three for years. Within five months our main service pages reached the top three and enquiries finally started coming from search.", highlight: "reached the top three", name: "Interior design studio", role: "Founder", rating: 5, tag: "Local SEO" },
    { quote: "Our brand now shows up when people ask ChatGPT and Gemini for recommendations in our category. That simply was not happening before.", highlight: "shows up when people ask ChatGPT", name: "B2B SaaS company", role: "Head of Marketing", rating: 5, tag: "AI SEO" },
    { quote: "Category pages were rewritten and the product feed cleaned up. Organic revenue grew every single month after the fix.", highlight: "Organic revenue grew every single month", name: "D2C skincare brand", role: "Co-founder", rating: 5, tag: "E-commerce SEO" },
    { quote: "They cut our wasted ad spend in the first fortnight and the cost per lead dropped without losing volume.", highlight: "cost per lead dropped", name: "Real estate developer", role: "Sales Director", rating: 5, tag: "PPC" },
    { quote: "The technical audit found crawl problems three previous agencies had missed. Once fixed, indexed pages doubled.", highlight: "indexed pages doubled", name: "Online education platform", role: "CTO", rating: 5, tag: "Technical SEO" },
    { quote: "We now appear in the map pack for all four of our clinic locations, and phone calls from Google have gone up a lot.", highlight: "map pack for all four", name: "Multi-location clinic", role: "Operations Manager", rating: 5, tag: "Local SEO" },
    { quote: "Clear monthly reports that our management actually reads. Every number is tied to leads, not vanity metrics.", highlight: "tied to leads", name: "Manufacturing company", role: "Managing Director", rating: 4, tag: "Technical SEO" },
    { quote: "Answer-ready content and schema helped our guides get quoted in AI Overviews. Traffic quality improved straight away.", highlight: "quoted in AI Overviews", name: "Fintech startup", role: "Growth Lead", rating: 5, tag: "AI SEO" },
    { quote: "Shopping campaigns and SEO finally work together. We stopped paying for clicks on terms we already rank for.", highlight: "finally work together", name: "Home decor store", role: "Owner", rating: 5, tag: "E-commerce SEO" },
    { quote: "Landing pages were rebuilt around search intent and our conversion rate from ads nearly doubled.", highlight: "nearly doubled", name: "Travel agency", role: "Marketing Manager", rating: 5, tag: "PPC" },
    { quote: "Honest advice, no long lock-in and a dedicated manager who replies the same day. Exactly what a small business needs.", highlight: "replies the same day", name: "Local bakery chain", role: "Owner", rating: 5, tag: "Local SEO" },
    { quote: "Core Web Vitals moved from red to green across the site and rankings followed within weeks.", highlight: "from red to green", name: "News publisher", role: "Product Manager", rating: 4, tag: "Technical SEO" },
  ],
};

const defaultCta = (title: string): PageSection => ({
  id: id(),
  type: "cta",
  isEnabled: true,
  sortOrder: 0,
  style: { background: "primary" },
  data: {
    title,
    text: "Talk to a strategist today. Get a free audit and a growth plan tailored to your business.",
    ctas: [
      { label: "Get Free Consultation", url: "/free-consultation", variant: "secondary" },
      { label: "Chat on WhatsApp", url: "whatsapp:", variant: "whatsapp" },
    ],
  },
});

const order = (sections: PageSection[]) =>
  sections.map((s, i) => ({ ...s, sortOrder: i + 1 }));

/* ---------------- Homepage ---------------- */
const home: Page = {
  id: "page_home",
  title: "Home",
  slug: "",
  template: "home",
  status: "published",
  isEnabled: true,
  disabledBehavior: "404",
  robots: "index",
  sortOrder: 0,
  updatedAt: NOW,
  metaTitle: "SEO & Digital Marketing Agency That Gets You Found Everywhere",
  metaDescription:
    "Grow organic traffic, leads and sales with result-driven SEO, AI search optimisation, PPC and content marketing. Get a free SEO audit today.",
  sections: order([
    {
      id: id(),
      type: "hero",
      isEnabled: true,
      sortOrder: 0,
      style: { background: "primary-soft" },
      data: {
        eyebrow: "Google · AI Search · Maps · Social",
        title: "Modern SEO Agency Helping Your Business *Get Found Everywhere*",
        description:
          "From Google rankings to AI answers in ChatGPT and Gemini, we build search visibility that turns into qualified leads and measurable revenue.",
        ctas: [],
        urlForm: { enabled: true, placeholder: "yourwebsite.com", buttonLabel: "Show Me What I'm Missing", targetPage: "/get-started" },
        backgroundVideo: { url: "/videos/hero-720.mp4", mobileUrl: "/videos/hero-480.mp4", poster: "/videos/hero-poster.jpg" },
        stats: [
          { value: "10+", label: "Years of experience" },
          { value: "500+", label: "Projects delivered" },
          { value: "1M+", label: "Keywords ranked" },
          { value: "95%", label: "Client retention" },
          { value: "24h", label: "Response time" },
        ],
        image: null,
        note: "Reply within 1 business day",
        highlights: ["Transparent monthly reporting", "No long-term lock-in", "Dedicated account manager"],
      },
    },
    {
      id: id(),
      type: "stats",
      isEnabled: false,
      sortOrder: 0,
      style: { background: "white" },
      data: {
        title: "",
        items: [
          { value: "10+", label: "Years of experience" },
          { value: "500+", label: "Projects delivered" },
          { value: "1M+", label: "Keywords ranked" },
          { value: "95%", label: "Client retention" },
        ],
      },
    },
    {
      id: id(),
      type: "trust_strip",
      isEnabled: true,
      sortOrder: 0,
      style: { background: "white", paddingY: "sm" },
      data: {
        title: "Trusted by growing brands across industries",
        items: ["E-commerce", "Healthcare", "Real Estate", "SaaS", "Education", "Travel", "Legal", "Local Services"],
      },
    },
    { id: id(), type: "offers", isEnabled: true, sortOrder: 0, style: { background: "white", paddingY: "sm" }, data: { title: "Current Offers" } },
    {
      id: id(),
      type: "pricing",
      isEnabled: true,
      sortOrder: 0,
      style: { background: "surface" },
      data: {
        eyebrow: "Plans & Pricing",
        title: "Affordable plans for *every stage* of growth",
        subtitle: "Transparent monthly pricing. Pick a starting point — we customise every plan to your goals.",
        ...PRICING_EXTRAS,
        plans: [
          { name: "SEO", price: "₹24,999", period: "/month", description: "Organic growth on Google", features: ["Keyword research & mapping", "On-page optimisation", "Technical fixes", "Monthly reporting"], cta: { label: "View Plans", url: "/packages/seo-packages", variant: "outline" }, secondaryCta: { label: "Contact Us", url: "/contact" } },
          { name: "PPC", price: "₹19,999", period: "/month", description: "Google & social ads management", features: ["Campaign setup", "Ad copy & A/B testing", "Conversion tracking", "Bid optimisation"], cta: { label: "View Plans", url: "/packages/ppc-packages", variant: "outline" }, secondaryCta: { label: "Contact Us", url: "/contact" } },
          { name: "AI SEO", price: "₹32,999", period: "/month", description: "Visibility in AI answers", badge: "Most Popular", highlighted: true, features: ["AI visibility audit", "Entity & schema optimisation", "Answer-ready content", "LLM mention tracking"], cta: { label: "View Plans", url: "/services/ai-seo", variant: "primary" }, secondaryCta: { label: "Contact Us", url: "/contact" } },
          { name: "Digital Marketing", price: "₹39,999", period: "/month", description: "Full-funnel growth", features: ["SEO + PPC + Social", "Content calendar", "Landing page CRO", "Dedicated strategist"], cta: { label: "View Plans", url: "/contact", variant: "outline" }, secondaryCta: { label: "Contact Us", url: "/contact" } },
        ],
      },
    },
    {
      id: id(),
      type: "card_grid",
      isEnabled: true,
      sortOrder: 0,
      style: { background: "white" },
      data: {
        eyebrow: "What We Do",
        title: "Services that drive *leads & sales*",
        columns: 3,
        items: [
          { icon: "search", title: "SEO Services", text: "Rank higher on Google with technical, on-page and off-page SEO built around your revenue keywords.", link: { label: "Learn more", url: "/services/seo" } },
          { icon: "sparkles", title: "AI SEO / GEO", text: "Get your brand cited in ChatGPT, Gemini, Perplexity and Google AI Overviews.", link: { label: "Learn more", url: "/services/ai-seo" } },
          { icon: "map-pin", title: "Local SEO", text: "Win the map pack and Google Business Profile searches in every city you serve.", link: { label: "Learn more", url: "/services/local-seo" } },
          { icon: "mouse-pointer-click", title: "PPC Management", text: "Profitable Google Ads and social campaigns with tight tracking and weekly optimisation.", link: { label: "Learn more", url: "/services/ppc" } },
          { icon: "shopping-cart", title: "E-commerce SEO", text: "Category, product and feed optimisation for Shopify, WooCommerce and Magento stores.", link: { label: "Learn more", url: "/services/ecommerce-seo" } },
          { icon: "pen-tool", title: "Content Marketing", text: "Search-led content that educates buyers, earns links and converts.", link: { label: "Learn more", url: "/services/content-marketing" } },
        ],
      },
    },
    { id: id(), type: "logo_carousel", isEnabled: true, sortOrder: 0, style: { background: "white" }, data: LOGO_CAROUSEL_DATA },
    {
      id: id(),
      type: "case_studies",
      isEnabled: true,
      sortOrder: 0,
      style: { background: "surface" },
      data: {
        eyebrow: "Results",
        title: "Real growth, *measured*",
        subtitle: "Sample case studies — replace with your own client results from the admin panel.",
        items: [
          { client: "Sample E-commerce Brand", industry: "E-commerce", challenge: "Low category-page visibility and thin product content.", result: "+180% organic revenue in 9 months", metrics: [{ label: "Organic traffic", value: "+220%" }, { label: "Top-3 keywords", value: "340" }] },
          { client: "Sample Clinic", industry: "Healthcare", challenge: "Invisible in local map results across 3 cities.", result: "3× more calls from Google Maps", metrics: [{ label: "Map-pack rankings", value: "42" }, { label: "Calls / month", value: "+210%" }] },
          { client: "Sample SaaS", industry: "Software", challenge: "High ad spend with poor lead quality.", result: "−38% cost per qualified lead", metrics: [{ label: "Demo bookings", value: "+65%" }, { label: "ROAS", value: "4.1×" }] },
        ],
      },
    },
    {
      id: id(),
      type: "process",
      isEnabled: true,
      sortOrder: 0,
      style: { background: "white" },
      data: {
        eyebrow: "How We Work",
        title: "A proven process from *audit to growth*",
        steps: [
          { title: "Audit & Discovery", text: "Technical audit, competitor analysis and keyword opportunity mapping." },
          { title: "Strategy", text: "A 90-day roadmap tied to traffic, leads and revenue goals." },
          { title: "Execution", text: "On-page, technical, content and authority building — every month." },
          { title: "Report & Scale", text: "Clear monthly reports, then double down on what works." },
        ],
      },
    },
    {
      id: id(),
      type: "tools",
      isEnabled: true,
      sortOrder: 0,
      style: { background: "primary-soft" },
      data: {
        eyebrow: "Free SEO Tools",
        title: "Check your website with our *free tools*",
        subtitle: "No sign-up required.",
        limit: 6,
        cta: { label: "View all tools", url: "/tools", variant: "primary" },
      },
    },
    { ...sampleTestimonials, id: id(), data: REVIEW_WALL_DATA },
    {
      id: id(),
      type: "card_grid",
      isEnabled: true,
      sortOrder: 0,
      style: { background: "white" },
      data: {
        eyebrow: "Why Choose Us",
        title: "Built on *knowledge, quality & trust*",
        columns: 4,
        items: [
          { icon: "graduation-cap", title: "Knowledge", text: "Certified specialists who follow every search update." },
          { icon: "badge-check", title: "Quality", text: "White-hat methods only — no shortcuts that risk penalties." },
          { icon: "shield-check", title: "Trust", text: "Transparent reports and full ownership of your accounts." },
          { icon: "wallet", title: "Affordable", text: "Plans for startups through enterprises, no hidden fees." },
        ],
      },
    },
    { id: id(), type: "blog_feed", isEnabled: true, sortOrder: 0, style: { background: "surface" }, data: { eyebrow: "From the Blog", title: "Latest SEO *insights*", limit: 3, cta: { label: "Read the blog", url: "/blog", variant: "outline" } } },
    {
      id: id(),
      type: "faq",
      isEnabled: true,
      sortOrder: 0,
      style: { background: "white" },
      data: {
        eyebrow: "FAQ",
        title: "Frequently asked *questions*",
        items: [
          { question: "How long does SEO take to show results?", answer: "Most sites see measurable movement in 3–4 months, with significant growth in 6–12 months depending on competition and the site's starting point." },
          { question: "Do you require a long-term contract?", answer: "No. Our plans are month-to-month. We earn your business through results and transparent reporting." },
          { question: "What is AI SEO?", answer: "AI SEO (also called GEO or AEO) optimises your brand so AI assistants like ChatGPT, Gemini and Perplexity mention and cite you in their answers." },
          { question: "Will I own my accounts and content?", answer: "Yes. Every account, report, piece of content and backlink we build belongs to you." },
        ],
      },
    },
    { ...defaultCta("Ready to grow your organic traffic?"), style: { background: "surface" }, data: TEAM_CTA_DATA } as PageSection,
  ]),
};

/* ---------------- Service / package template (from PPC reference structure) ---------------- */
function servicePage(opts: {
  slug: string;
  title: string;
  template?: Page["template"];
  eyebrow: string;
  heading: string;
  description: string;
  metaDescription: string;
  why: string;
  features: { icon: string; title: string; text: string }[];
  pricingTable?: PricingTableSection["data"];
  faqs: { question: string; answer: string }[];
}): Page {
  return {
    id: `page_${opts.slug.replace(/\W/g, "_")}`,
    title: opts.title,
    slug: opts.slug,
    template: opts.template ?? "service",
    status: "published",
    isEnabled: true,
    disabledBehavior: "404",
    robots: "index",
    sortOrder: 10,
    updatedAt: NOW,
    metaTitle: opts.title,
    metaDescription: opts.metaDescription,
    banner: { eyebrow: opts.eyebrow, title: opts.heading, description: opts.description },
    sections: order(
      [
        {
          id: id(),
          type: "rich_text",
          isEnabled: true,
          sortOrder: 0,
          style: { background: "white" },
          data: { eyebrow: "Why it matters", title: `Why businesses choose our *${opts.title}*`, html: opts.why },
        },
        {
          id: id(),
          type: "stats",
          isEnabled: true,
          sortOrder: 0,
          style: { background: "primary-soft", paddingY: "sm" },
          data: { title: "", items: [{ value: "500+", label: "Projects delivered" }, { value: "95%", label: "Client retention" }, { value: "24h", label: "Response time" }, { value: "100%", label: "Transparent reporting" }] },
        },
        opts.pricingTable
          ? ({ id: id(), type: "pricing_table", isEnabled: true, sortOrder: 0, style: { background: "white" }, data: opts.pricingTable } satisfies PageSection)
          : null,
        {
          id: id(),
          type: "card_grid",
          isEnabled: true,
          sortOrder: 0,
          style: { background: "surface" },
          data: { eyebrow: "What's included", title: "Everything you need to *win*", columns: 3, items: opts.features },
        },
        {
          id: id(),
          type: "process",
          isEnabled: true,
          sortOrder: 0,
          style: { background: "white" },
          data: {
            eyebrow: "Our Process",
            title: "The process behind our *results*",
            steps: [
              { title: "Audit", text: "We analyse your site, competitors and market." },
              { title: "Plan", text: "A clear roadmap with priorities and KPIs." },
              { title: "Execute", text: "Our specialists implement every month." },
              { title: "Optimise", text: "Measure, report and improve continuously." },
            ],
          },
        },
        { ...sampleTestimonials, id: id() },
        { id: id(), type: "faq", isEnabled: true, sortOrder: 0, style: { background: "white" }, data: { eyebrow: "FAQ", title: `FAQs about our *${opts.title}*`, items: opts.faqs } },
        defaultCta(`Ready to get results with our ${opts.title}?`),
      ].filter(Boolean) as PageSection[],
    ),
  };
}

const genericFaqs = [
  { question: "How soon will I see results?", answer: "Initial improvements typically appear within the first 4–8 weeks, with compounding growth over 3–6 months." },
  { question: "Is there a minimum contract period?", answer: "No. All plans are month-to-month and you can upgrade, downgrade or cancel anytime." },
  { question: "How do you report performance?", answer: "You get a monthly report covering rankings, traffic, conversions and next steps, plus access to live dashboards." },
];

const ppcPackages = servicePage({
  slug: "packages/ppc-packages",
  title: "PPC Packages",
  template: "package",
  eyebrow: "PPC Management Packages",
  heading: "Affordable *PPC Packages* for Every Business",
  description: "Transparent PPC pricing packages covering Google Ads, Microsoft Ads and social — built to maximise every rupee of ad spend.",
  metaDescription: "Compare transparent PPC management packages for Google Ads, Bing and social ads. Pick a plan that fits your budget and start converting more clicks.",
  why: "<p>Paid search puts your business in front of buyers at the exact moment they search. Our PPC packages combine expert campaign structure, compelling ad copy and rigorous conversion tracking so that every click has a purpose.</p><p>Management fees are separate from ad spend — you keep full ownership of your ad accounts and data.</p>",
  pricingTable: {
    eyebrow: "Pricing",
    title: "Compare our *PPC plans*",
    subtitle: "Management fee only — ad spend is paid directly to the platforms.",
    plans: [
      { name: "Starter", price: "₹19,999", period: "/mo", cta: { label: "Get Started", url: "/contact", variant: "outline" } },
      { name: "Growth", price: "₹36,999", period: "/mo", highlighted: true, cta: { label: "Get Started", url: "/contact", variant: "primary" } },
      { name: "Scale", price: "₹64,999", period: "/mo", cta: { label: "Get Started", url: "/contact", variant: "outline" } },
    ],
    rows: [
      { feature: "Monthly ad spend managed", values: ["Up to ₹1,50,000", "Up to ₹6,00,000", "Up to ₹15,00,000"] },
      { feature: "Platforms", values: ["Google", "Google + Microsoft", "Google, Microsoft, Meta"] },
      { feature: "Campaign setup & structure", values: [true, true, true] },
      { feature: "Conversion tracking", values: [true, true, true] },
      { feature: "Ad copy A/B testing", values: [false, true, true] },
      { feature: "Landing page recommendations", values: [false, true, true] },
      { feature: "Remarketing campaigns", values: [false, true, true] },
      { feature: "Dedicated PPC manager", values: [false, false, true] },
      { feature: "Reporting", values: ["Monthly", "Bi-weekly", "Weekly"] },
    ],
  },
  features: [
    { icon: "search", title: "Google Search Ads", text: "High-intent keyword campaigns with tight match types." },
    { icon: "monitor", title: "Display & Remarketing", text: "Re-engage visitors who didn't convert the first time." },
    { icon: "shopping-cart", title: "Shopping Ads", text: "Optimised product feeds for e-commerce stores." },
    { icon: "youtube", title: "YouTube Ads", text: "Video campaigns that build awareness and demand." },
    { icon: "users", title: "Social Ads", text: "Meta and LinkedIn campaigns for precise audience targeting." },
    { icon: "bar-chart-3", title: "Analytics & CRO", text: "GA4 tracking and landing page optimisation." },
  ],
  faqs: [
    { question: "What is included in the management fee vs. the ad spend?", answer: "The management fee covers strategy, setup, optimisation and reporting. Ad spend is billed directly by Google, Microsoft or Meta to your own account." },
    { question: "Do I need a Google Ads account already?", answer: "No — we can set one up for you, and it will always be owned by you." },
    ...genericFaqs,
  ],
});

const seoPackages = servicePage({
  slug: "packages/seo-packages",
  title: "SEO Packages",
  template: "package",
  eyebrow: "SEO Pricing",
  heading: "Transparent *SEO Packages* That Grow With You",
  description: "Monthly SEO plans for local businesses, growing brands and enterprises — no lock-in, no hidden fees.",
  metaDescription: "Compare affordable monthly SEO packages with clear deliverables, transparent reporting and no long-term contracts.",
  why: "<p>SEO compounds. Every optimised page, fixed technical issue and earned link keeps working for you month after month. Our packages give you a clear scope and predictable investment.</p>",
  pricingTable: {
    eyebrow: "Pricing",
    title: "Compare our *SEO plans*",
    plans: [
      { name: "Local", price: "₹24,999", period: "/mo", cta: { label: "Get Started", url: "/contact", variant: "outline" } },
      { name: "Business", price: "₹44,999", period: "/mo", highlighted: true, cta: { label: "Get Started", url: "/contact", variant: "primary" } },
      { name: "Enterprise", price: "Custom", cta: { label: "Contact Us", url: "/contact", variant: "outline" } },
    ],
    rows: [
      { feature: "Target keywords", values: ["15", "40", "100+"] },
      { feature: "Technical SEO audit", values: [true, true, true] },
      { feature: "On-page optimisation", values: ["5 pages", "15 pages", "Unlimited"] },
      { feature: "Google Business Profile", values: [true, true, true] },
      { feature: "Content creation", values: ["2 posts", "4 posts", "Custom"] },
      { feature: "Link building", values: [false, true, true] },
      { feature: "AI search optimisation", values: [false, true, true] },
      { feature: "Reporting", values: ["Monthly", "Monthly", "Weekly"] },
    ],
  },
  features: [
    { icon: "wrench", title: "Technical SEO", text: "Speed, crawlability, indexing and Core Web Vitals." },
    { icon: "file-text", title: "On-Page SEO", text: "Titles, content, internal links and schema." },
    { icon: "link", title: "Link Building", text: "Relevant, white-hat backlinks from real sites." },
    { icon: "map-pin", title: "Local SEO", text: "Google Business Profile and citation management." },
    { icon: "sparkles", title: "AI Search", text: "Entity optimisation for AI-generated answers." },
    { icon: "bar-chart-3", title: "Reporting", text: "Clear monthly reports with next actions." },
  ],
  faqs: genericFaqs,
});

const services: Page[] = [
  ["services/seo", "SEO Services", "Search Engine Optimisation", "Result-Driven *SEO Services* That Grow Revenue", "Technical, on-page and off-page SEO tailored to the keywords that bring you customers."],
  ["services/local-seo", "Local SEO", "Local SEO Services", "Dominate *Local Search* & Google Maps", "Rank in the map pack and Google Business Profile in every location you serve."],
  ["services/technical-seo", "Technical SEO", "Technical SEO Audit", "In-Depth *Technical SEO* Audits & Fixes", "Find and fix the crawl, index, speed and structure issues holding your rankings back."],
  ["services/ecommerce-seo", "E-commerce SEO", "E-commerce SEO", "*E-commerce SEO* That Sells More Products", "Category, product and feed optimisation for Shopify, WooCommerce and Magento."],
  ["services/ai-seo", "AI SEO", "AI SEO / GEO", "Get Your Brand Mentioned in *AI Answers*", "Optimise for ChatGPT, Gemini, Perplexity and Google AI Overviews."],
  ["services/ppc", "PPC Management", "Pay-Per-Click", "Profitable *PPC Management* Services", "Google Ads, Microsoft Ads and social campaigns focused on cost per lead."],
  ["services/social-media", "Social Media Marketing", "Social Media", "*Social Media Marketing* That Builds Demand", "Organic and paid social strategy across Meta, LinkedIn and YouTube."],
  ["services/content-marketing", "Content Marketing", "Content Marketing", "Search-Led *Content Marketing*", "Content that ranks, earns links and turns readers into leads."],
  ["services/web-design", "Web Design", "Web Design", "SEO-Friendly *Web Design* That Converts", "Fast, responsive websites built for search and conversions from day one."],
].map(([slug, title, eyebrow, heading, description]) =>
  servicePage({
    slug,
    title,
    eyebrow,
    heading,
    description,
    metaDescription: `${description} Get a free consultation with our ${title.toLowerCase()} specialists.`,
    why: `<p>${description} Our specialists combine proven methodology with transparent reporting, so you always know what was done and what it delivered.</p><p>Every engagement starts with a free audit and a clear plan — no long-term contracts.</p>`,
    features: [
      { icon: "search", title: "Research & Audit", text: "Deep analysis of your site, market and competitors." },
      { icon: "target", title: "Strategy", text: "Priorities mapped to traffic, leads and revenue." },
      { icon: "wrench", title: "Implementation", text: "Hands-on execution by experienced specialists." },
      { icon: "file-text", title: "Content", text: "Pages and articles written for people and search." },
      { icon: "link", title: "Authority", text: "Earned mentions and links from relevant sites." },
      { icon: "bar-chart-3", title: "Reporting", text: "Monthly reports with clear next steps." },
    ],
    faqs: genericFaqs,
  }),
);

function simplePage(slug: string, title: string, heading: string, description: string, html: string, template: Page["template"] = "default"): Page {
  return {
    id: `page_${slug.replace(/\W/g, "_")}`,
    title,
    slug,
    template,
    status: "published",
    isEnabled: true,
    disabledBehavior: "404",
    robots: "index",
    sortOrder: 20,
    updatedAt: NOW,
    metaTitle: title,
    metaDescription: description,
    banner: { title: heading, description },
    sections: order([
      { id: id(), type: "rich_text", isEnabled: true, sortOrder: 0, style: { background: "white" }, data: { title: "", html } },
      ...(template === "legal" ? [] : [defaultCta("Let's grow your business together")]),
    ]),
  };
}

const contactForm = (title: string): PageSection => ({
  id: id(),
  type: "contact_form",
  isEnabled: true,
  sortOrder: 0,
  style: { background: "white" },
  data: {
    eyebrow: "Get in touch",
    title,
    subtitle: "Tell us about your business and goals. A strategist will reply within 1 business day.",
    services: ["SEO Services", "AI SEO", "Local SEO", "PPC Management", "Social Media Marketing", "Content Marketing", "Web Design", "Other"],
    showContactDetails: true,
  },
});

const contact: Page = {
  ...simplePage("contact", "Contact Us", "Let's *Talk Growth*", "Questions about SEO, PPC or our packages? We're here to help.", ""),
  sections: order([contactForm("Send us a *message*")]),
};

const freeConsultation: Page = {
  ...simplePage("free-consultation", "Free Consultation", "Book Your *Free SEO Consultation*", "Get a free website audit and a personalised growth plan — no obligation.", ""),
  sections: order([
    contactForm("Request your *free audit*"),
    { ...sampleTestimonials, id: id() },
  ]),
};

/** Second step of the hero URL box: detailed project form with the website pre-filled. */
export const PROJECT_FORM_DATA = {
  title: "Let's Discuss Your *Project*",
  services: ["SEO Services", "AI SEO / GEO", "Local SEO", "PPC Management", "Social Media Marketing", "Content Marketing", "Web Design", "Free Website Audit", "Other"],
  submitLabel: "Submit",
  sideTitle: "Hate filling out forms?",
  showContactDetails: true,
  sideItems: [],
  stepsTitle: "What do we have for you?",
  steps: [
    "A growth consultant reviews your website and contacts you using the details you share.",
    "We discuss your goals and challenges, then recommend what's best for your business.",
    "Once you're happy with the plan, we start executing it and report progress every month.",
  ],
  quote: { text: "Our goal is simple: help every client get found by the customers already searching for them.", author: "Founder Name", role: "Founder & CEO" },
};

const getStarted: Page = {
  ...simplePage("get-started", "Get Started", "Get Your Free *Growth Plan*", "Share a few details and a strategist will review your website and reply within 1 business day.", "", "landing"),
  sections: order([{ id: id(), type: "project_form", isEnabled: true, sortOrder: 0, style: { background: "primary" }, data: PROJECT_FORM_DATA }]),
};

export const seedPages: Page[] = [
  home,
  seoPackages,
  ppcPackages,
  ...services,
  contact,
  freeConsultation,
  getStarted,
  simplePage("about", "About Us", "About *RankVista Digital*", "A team of search specialists helping businesses grow online.", "<p>We're a team of SEO strategists, content writers, developers and paid-media specialists. Our mission is simple: make search the most reliable growth channel for every client we work with.</p><p><em>Placeholder content — edit this page from Admin → Pages.</em></p>"),
  simplePage("why-choose-us", "Why Choose Us", "Why Businesses *Choose Us*", "Transparent, white-hat and focused on revenue — not vanity metrics.", "<ul><li>Month-to-month plans with no lock-in</li><li>You own every account, asset and report</li><li>Specialists in SEO, AI search and paid media under one roof</li><li>Clear monthly reporting tied to business outcomes</li></ul>"),
  simplePage("our-process", "Our Process", "Our *Proven Process*", "From audit to growth in four clear stages.", "<ol><li><strong>Audit & discovery</strong> — technical, content and competitor analysis.</li><li><strong>Strategy</strong> — a prioritised 90-day roadmap.</li><li><strong>Execution</strong> — monthly implementation by specialists.</li><li><strong>Reporting</strong> — measure, learn and scale.</li></ol>"),
  simplePage("privacy-policy", "Privacy Policy", "Privacy Policy", "How we collect, use and protect your information.", "<p><em>Placeholder — replace with your legal privacy policy from Admin → Pages.</em></p><h2>Information we collect</h2><p>When you submit an inquiry we collect the details you provide, such as your name, email, phone number and message, to respond to your request.</p><h2>How we use it</h2><p>We use your information only to respond to inquiries and provide requested services. We do not sell personal data.</p>", "legal"),
  simplePage("terms-and-conditions", "Terms & Conditions", "Terms & Conditions", "The terms that govern use of this website.", "<p><em>Placeholder — replace with your legal terms from Admin → Pages.</em></p>", "legal"),
];
