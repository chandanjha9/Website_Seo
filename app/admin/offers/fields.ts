import type { Field } from "@/lib/admin/fields";

export const OFFER_FIELDS: Field[] = [
  { name: "title", label: "Offer title", type: "text", required: true },
  { name: "placement", label: "Where to show", type: "select", options: [
    { value: "homepage_section", label: "Homepage offer banner" },
    { value: "top_bar", label: "Top bar (site-wide)" },
    { value: "hero_banner", label: "Hero banner (reserved)" },
  ] },
  { name: "description", label: "Description", type: "textarea" },
  { name: "starts_at", label: "Starts", type: "datetime" },
  { name: "ends_at", label: "Expires", type: "datetime" },
  { name: "priority", label: "Priority (higher shows first)", type: "number" },
  { name: "is_active", label: "Active", type: "boolean" },
  { name: "cta", label: "Button", type: "cta" },
  { name: "banner", label: "Banner image (optional)", type: "image" },
];
