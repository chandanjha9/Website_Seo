/** Cache tags shared by the public repository (readers) and admin actions (invalidators). */
export const TAGS = {
  settings: "settings",
  menus: "menus",
  social: "social",
  pages: "pages",
  page: (slug: string) => `page:${slug || "home"}`,
  blog: "blog",
  offers: "offers",
  tools: "tools",
} as const;
