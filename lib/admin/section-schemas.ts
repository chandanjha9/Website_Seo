import type { Field } from "./fields";
import { LOGO_MARKS, LOGO_TYPE_STYLES, type SectionType } from "@/lib/content/types";

const heading: Field[] = [
  { name: "eyebrow", label: "Eyebrow (small label above title)", type: "text" },
  { name: "title", label: "Title", type: "text", help: "Wrap words in *asterisks* to highlight them in the brand colour." },
  { name: "subtitle", label: "Subtitle", type: "textarea", links: true },
];

export const SECTION_LABELS: Record<SectionType, string> = {
  hero: "Hero banner",
  stats: "Statistics",
  trust_strip: "Trust strip (industries / badges)",
  card_grid: "Cards grid (services, features)",
  pricing: "Pricing cards",
  pricing_table: "Pricing comparison table",
  process: "Process steps",
  testimonials: "Testimonials",
  case_studies: "Case studies",
  faq: "FAQ",
  cta: "Call-to-action band",
  rich_text: "Text block (rich text + image)",
  tools: "SEO tools grid",
  offers: "Active offers",
  blog_feed: "Latest blog posts",
  contact_form: "Contact / inquiry form",
  project_form: "Project inquiry form (detailed)",
  logo_carousel: "Client logo carousel",
};

export const SECTION_SCHEMAS: Record<SectionType, Field[]> = {
  logo_carousel: [
    ...heading,
    { name: "hint", label: "Hint under the logos", type: "text", placeholder: "Tap a logo to see what we did for them.", help: "Type - to hide it." },
    { name: "items", label: "Client logos (first half = top row, second half = bottom row)", type: "list", itemLabel: "Logo", fields: [
      { name: "name", label: "Company name", type: "text" },
      { name: "place", label: "Town / city", type: "text" },
      { name: "industry", label: "Industry", type: "text" },
      { name: "mark", label: "Logo mark", type: "select", options: LOGO_MARKS.map((m) => ({ value: m, label: m })) },
      { name: "color", label: "Brand colour", type: "color" },
      { name: "typeStyle", label: "Wordmark style", type: "select", options: LOGO_TYPE_STYLES.map((m) => ({ value: m, label: m })) },
      { name: "quote", label: "Quote (shown when the logo is tapped)", type: "textarea" },
      { name: "author", label: "Who said it (e.g. Founder)", type: "text" },
      { name: "statValue", label: "Result (e.g. +180%)", type: "text" },
      { name: "statLabel", label: "Result label (e.g. organic leads)", type: "text" },
      { name: "sample", label: "Sample content (shows a “Sample” label)", type: "boolean" },
    ] },
  ],
  hero: [
    { name: "eyebrow", label: "Eyebrow", type: "text" },
    { name: "title", label: "Heading", type: "text", help: "Wrap words in *asterisks* to highlight them." },
    { name: "description", label: "Description", type: "textarea", links: true },
    { name: "highlights", label: "Highlights (tick list)", type: "strings" },
    { name: "ctas", label: "Buttons", type: "list", itemLabel: "Button", fields: [
      { name: "label", label: "Text", type: "text" },
      { name: "url", label: "Link", type: "url" },
      { name: "variant", label: "Style", type: "select", options: [
        { value: "primary", label: "Primary" }, { value: "outline", label: "Outline" }, { value: "secondary", label: "Secondary" }, { value: "whatsapp", label: "WhatsApp" },
      ] },
    ] },
    { name: "urlForm", label: "Website URL box (“Show me what I'm missing”)", type: "group", fields: [
      { name: "enabled", label: "Show the website URL box", type: "boolean" },
      { name: "placeholder", label: "Placeholder", type: "text", placeholder: "yourwebsite.com" },
      { name: "buttonLabel", label: "Button text", type: "text", placeholder: "Show Me What I'm Missing" },
      { name: "targetPage", label: "Opens this page (website is pre-filled there)", type: "text", placeholder: "/get-started" },
    ] },
    { name: "note", label: "Small note under the buttons (phone number is added automatically when the URL box is on)", type: "text" },
    { name: "image", label: "Side image (used only when no background video; empty = built-in illustration)", type: "image" },
    { name: "backgroundVideo", label: "Background video (plays muted on loop behind the text)", type: "group", fields: [
      { name: "url", label: "Video URL (MP4) — leave empty for no video", type: "text", placeholder: "/videos/hero-720.mp4" },
      { name: "mobileUrl", label: "Smaller video for phones (optional)", type: "text", placeholder: "/videos/hero-480.mp4" },
      { name: "poster", label: "Poster image shown while the video loads", type: "text", placeholder: "/videos/hero-poster.jpg" },
    ] },
    { name: "stats", label: "Stats bar over the video (e.g. 10+ / Years of experience)", type: "list", itemLabel: "Stat", fields: [
      { name: "value", label: "Value (a trailing + or % is shown in orange)", type: "text" },
      { name: "label", label: "Label", type: "text" },
    ] },
  ],
  stats: [...heading, { name: "items", label: "Statistics", type: "list", itemLabel: "Statistic", fields: [
    { name: "value", label: "Value (e.g. 500+)", type: "text" },
    { name: "label", label: "Label", type: "text" },
  ] }],
  trust_strip: [{ name: "title", label: "Title", type: "text" }, { name: "items", label: "Items", type: "strings" }],
  card_grid: [
    ...heading,
    { name: "columns", label: "Columns", type: "select", options: [{ value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4" }] },
    { name: "items", label: "Cards", type: "list", itemLabel: "Card", fields: [
      { name: "title", label: "Title", type: "text" },
      { name: "icon", label: "Icon", type: "icon" },
      { name: "text", label: "Text", type: "textarea", links: true },
      { name: "link", label: "Link (optional)", type: "cta" },
    ] },
  ],
  pricing: [...heading,
    { name: "yearlyMonthsFree", label: "Months free on yearly billing (0 hides the Monthly / Yearly toggle)", type: "number", help: "Yearly prices are calculated from the monthly price, e.g. 2 → pay 10 months for 12." },
    { name: "compare", label: "“Compare every feature” table (optional)", type: "list", itemLabel: "Group", fields: [
      { name: "group", label: "Group name", type: "text", placeholder: "Reporting & Support" },
      { name: "rows", label: "Rows", type: "list", itemLabel: "Row", fields: [
        { name: "feature", label: "Feature", type: "text" },
        { name: "values", label: "One value per plan, in plan order (yes = ✓, no = –, or short text)", type: "strings" },
      ] },
    ] },
    { name: "plans", label: "Plans", type: "list", itemLabel: "Plan", fields: [
    { name: "name", label: "Plan name", type: "text" },
    { name: "price", label: "Monthly price (e.g. ₹24,999)", type: "text" },
    { name: "period", label: "Period (e.g. /month)", type: "text" },
    { name: "description", label: "Short description", type: "text" },
    { name: "badge", label: "Badge (e.g. Most Popular)", type: "text" },
    { name: "highlighted", label: "Highlight this plan", type: "boolean" },
    { name: "features", label: "Features", type: "strings" },
    { name: "cta", label: "Main button", type: "cta" },
    { name: "secondaryCta", label: "Secondary link", type: "cta" },
  ] }],
  pricing_table: [
    ...heading,
    { name: "plans", label: "Plans (columns)", type: "list", itemLabel: "Plan", fields: [
      { name: "name", label: "Name", type: "text" },
      { name: "price", label: "Price", type: "text" },
      { name: "period", label: "Period", type: "text" },
      { name: "highlighted", label: "Highlight column", type: "boolean" },
      { name: "cta", label: "Button", type: "cta" },
    ] },
    { name: "rows", label: "Feature rows", type: "list", itemLabel: "Row", fields: [
      { name: "feature", label: "Feature", type: "text" },
      { name: "values", label: "Values per plan (one per line; use yes / no for ✓ / –)", type: "strings" },
    ] },
  ],
  process: [...heading, { name: "steps", label: "Steps", type: "list", itemLabel: "Step", fields: [
    { name: "title", label: "Title", type: "text" },
    { name: "text", label: "Text", type: "textarea", links: true },
  ] }],
  testimonials: [
    ...heading,
    { name: "layout", label: "Layout", type: "select", options: [
      { value: "grid", label: "Cards (grid)" },
      { value: "wall", label: "Review wall (auto-scrolling columns + filters)" },
      { value: "social", label: "Social wall (scrolling headline + post-style cards in windows)" },
    ], help: "Review wall: the score and counts are calculated from the reviews below. The highlighted title word (*word*) gets a marker band." },
    { name: "cta", label: "Button (review wall)", type: "cta" },
    { name: "labels", label: "Review wall: wording", type: "group", fields: [
      { name: "score", label: "Under the score", type: "text", placeholder: "from {n} client reviews", help: "{n} = number of rated reviews" },
      { name: "countAll", label: "Count line (All)", type: "text", placeholder: "{n} reviews from our clients" },
      { name: "countFiltered", label: "Count line (filtered)", type: "text", placeholder: "{n} reviews mention {tag}", help: "{tag} = selected filter" },
      { name: "allChip", label: "“All” filter chip", type: "text", placeholder: "All" },
      { name: "bar", label: "Social wall: text in the bottom bar", type: "text", placeholder: "Growing brands across India trust us with their search" },
    ] },
    { name: "items", label: "Testimonials", type: "list", itemLabel: "Testimonial", fields: [
      { name: "quote", label: "Quote", type: "textarea" },
      { name: "highlight", label: "Highlight phrase (must appear in the quote exactly)", type: "text" },
      { name: "name", label: "Name", type: "text" },
      { name: "role", label: "Role / company", type: "text" },
      { name: "rating", label: "Rating (1–5)", type: "number" },
      { name: "tag", label: "Service tag (used as the filter)", type: "text", placeholder: "Local SEO" },
      { name: "date", label: "Month", type: "text", placeholder: "Nov 2026" },
      { name: "verified", label: "Verified client (shows a tick)", type: "boolean" },
    ] },
  ],
  case_studies: [...heading, { name: "items", label: "Case studies", type: "list", itemLabel: "Case study", fields: [
    { name: "client", label: "Client", type: "text" },
    { name: "industry", label: "Industry", type: "text" },
    { name: "result", label: "Headline result", type: "text" },
    { name: "challenge", label: "Challenge", type: "textarea" },
    { name: "metrics", label: "Metrics", type: "list", itemLabel: "Metric", fields: [
      { name: "label", label: "Label", type: "text" },
      { name: "value", label: "Value", type: "text" },
    ] },
    { name: "link", label: "Link (optional)", type: "cta" },
  ] }],
  faq: [...heading,
    { name: "image", label: "Image beside the questions (optional; without it the questions are centred)", type: "image" },
    { name: "items", label: "Questions", type: "list", itemLabel: "Question", fields: [
    { name: "question", label: "Question", type: "text" },
    { name: "answer", label: "Answer", type: "textarea", links: true },
  ] }],
  cta: [
    { name: "layout", label: "Layout", type: "select", options: [
      { value: "band", label: "Coloured band with buttons" },
      { value: "team", label: "Talk to our strategists (WhatsApp team card)" },
    ] },
    { name: "title", label: "Title", type: "text", help: "Wrap words in *asterisks* to highlight them." },
    { name: "text", label: "Text", type: "textarea", links: true },
    { name: "points", label: "Team card: tick list", type: "strings" },
    { name: "labels", label: "Team card: wording", type: "group", fields: [
      { name: "online", label: "Badge when online", type: "text", placeholder: "Team online right now" },
      { name: "offline", label: "Badge outside office hours", type: "text", placeholder: "Team back at {time}", help: "{time} = opening time" },
      { name: "personOnline", label: "Person status when online", type: "text", placeholder: "Online, {reply}", help: "{reply} = the person's reply-time text" },
      { name: "personOffline", label: "Person status outside hours", type: "text", placeholder: "Replies from {time}" },
      { name: "chat", label: "WhatsApp button text", type: "text", placeholder: "Chat now" },
    ] },
    { name: "meta", label: "Team card: small facts under the list", type: "list", itemLabel: "Fact", fields: [
      { name: "value", label: "Value (e.g. 10+)", type: "text" },
      { name: "label", label: "Label (e.g. years)", type: "text" },
    ] },
    { name: "hours", label: "Team card: office hours (India time) for the “online now” badge", type: "group", fields: [
      { name: "from", label: "From (24h, e.g. 09:30)", type: "text" },
      { name: "to", label: "To (24h, e.g. 18:30)", type: "text" },
      { name: "days", label: "Days", type: "select", options: [
        { value: "mon-sat", label: "Monday – Saturday" }, { value: "mon-fri", label: "Monday – Friday" }, { value: "all", label: "Every day" },
      ] },
    ] },
    { name: "team", label: "Team card: people", type: "list", itemLabel: "Person", fields: [
      { name: "name", label: "Name", type: "text" },
      { name: "role", label: "Role", type: "text" },
      { name: "photo", label: "Photo (optional; initials are shown otherwise)", type: "image" },
      { name: "replyTime", label: "Reply time text", type: "text", placeholder: "replies in minutes" },
      { name: "whatsapp", label: "Own WhatsApp number (optional, with country code)", type: "text" },
      { name: "message", label: "Pre-filled message ({name} = this person)", type: "textarea" },
    ] },
    { name: "call", label: "Team card: book-a-call box", type: "group", fields: [
      { name: "title", label: "Title", type: "text" },
      { name: "text", label: "Text", type: "text" },
      { name: "cta", label: "Button", type: "cta" },
    ] },
    { name: "ctas", label: "Buttons", type: "list", itemLabel: "Button", fields: [
      { name: "label", label: "Text", type: "text" },
      { name: "url", label: "Link", type: "url" },
      { name: "variant", label: "Style", type: "select", options: [
        { value: "secondary", label: "Secondary (amber)" }, { value: "primary", label: "Primary" }, { value: "whatsapp", label: "WhatsApp" }, { value: "outline", label: "Outline" },
      ] },
    ] },
  ],
  rich_text: [
    ...heading,
    { name: "html", label: "Content", type: "html" },
    { name: "image", label: "Side image (optional)", type: "image" },
    { name: "imagePosition", label: "Image position", type: "select", options: [{ value: "right", label: "Right" }, { value: "left", label: "Left" }] },
  ],
  tools: [...heading, { name: "limit", label: "Number of tools to show", type: "number" }, { name: "cta", label: "Button", type: "cta" }],
  offers: [{ name: "title", label: "Internal title", type: "text", help: "Shows all active offers placed on the homepage (manage them in Offers & Promotions)." }],
  blog_feed: [...heading, { name: "limit", label: "Number of posts", type: "number" }, { name: "featuredOnly", label: "Featured posts only", type: "boolean" }, { name: "cta", label: "Button", type: "cta" }],
  contact_form: [...heading, { name: "services", label: "Service options", type: "strings" }, { name: "showContactDetails", label: "Show contact details next to the form", type: "boolean" }],
  project_form: [
    ...heading,
    { name: "services", label: "“Looking for” options", type: "strings" },
    { name: "submitLabel", label: "Submit button text", type: "text" },
    { name: "sideTitle", label: "Side card title", type: "text", placeholder: "Hate filling out forms?" },
    { name: "showContactDetails", label: "Show email, phone & WhatsApp from Website Settings", type: "boolean" },
    { name: "sideItems", label: "Extra contact lines", type: "list", itemLabel: "Line", fields: [
      { name: "label", label: "Label (e.g. For Reseller Partners)", type: "text" },
      { name: "value", label: "Value (email / phone / text)", type: "text" },
      { name: "href", label: "Link (mailto:…, tel:…, https://…) — optional", type: "text" },
    ] },
    { name: "stepsTitle", label: "Steps title", type: "text", placeholder: "What happens next?" },
    { name: "steps", label: "Steps", type: "strings" },
    { name: "quote", label: "Quote", type: "group", fields: [
      { name: "text", label: "Quote text", type: "textarea" },
      { name: "author", label: "Author", type: "text" },
      { name: "role", label: "Role", type: "text" },
    ] },
  ],
};

export const STYLE_FIELDS: Field[] = [
  { name: "background", label: "Background", type: "select", options: [
    { value: "white", label: "White" }, { value: "surface", label: "Light grey" }, { value: "primary-soft", label: "Light teal" },
    { value: "primary", label: "Brand (dark teal)" }, { value: "dark", label: "Dark" },
  ] },
  { name: "paddingY", label: "Spacing", type: "select", options: [{ value: "md", label: "Normal" }, { value: "sm", label: "Compact" }, { value: "lg", label: "Large" }] },
];

/** Normalises editor values into the shapes components expect (e.g. columns as number, yes/no → booleans). */
export function normalizeSectionData(type: SectionType, data: Record<string, unknown>) {
  const d = { ...data };
  if (type === "card_grid" && d.columns) d.columns = Number(d.columns);
  if (type === "pricing") {
    const n = Math.round(Number(d.yearlyMonthsFree));
    d.yearlyMonthsFree = Number.isFinite(n) ? Math.min(11, Math.max(0, n)) : 0;
  }
  if (type === "testimonials" && Array.isArray(d.items)) {
    d.items = (d.items as Record<string, unknown>[]).map((i) => {
      const r = Math.round(Number(i.rating));
      return { ...i, rating: Number.isFinite(r) && r > 0 ? Math.min(5, r) : undefined, tag: String(i.tag ?? "").trim() || undefined, highlight: String(i.highlight ?? "").trim() || undefined };
    });
  }
  if (type === "pricing_table" && Array.isArray(d.rows)) {
    d.rows = (d.rows as { feature: string; values: (string | boolean)[] }[]).map((r) => ({
      ...r,
      values: (r.values ?? []).map((v) => (v === "yes" || v === true ? true : v === "no" || v === false ? false : v)),
    }));
  }
  return d;
}

/** Inverse of normalize for editing (booleans → yes/no). */
export function denormalizeSectionData(type: SectionType, data: Record<string, unknown>) {
  const d = { ...data };
  if (type === "card_grid" && d.columns) d.columns = String(d.columns);
  if (type === "pricing_table" && Array.isArray(d.rows)) {
    d.rows = (d.rows as { feature: string; values: (string | boolean)[] }[]).map((r) => ({
      ...r,
      values: (r.values ?? []).map((v) => (v === true ? "yes" : v === false ? "no" : v)),
    }));
  }
  return d;
}
