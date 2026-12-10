import "server-only";
import sanitizeHtml from "sanitize-html";

/** Allow-list sanitiser for admin-authored rich text (blog posts, rich_text sections). */
export function cleanHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li",
      "blockquote", "code", "pre", "hr", "img", "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td", "span",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "width", "height", "loading"],
      th: ["scope"],
      "*": [],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https"] },
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: attribs.target === "_blank" ? { ...attribs, rel: "noopener noreferrer" } : attribs,
      }),
    },
  });
}

/** Recursively sanitises any `html` string fields inside section data. */
export function cleanSectionData<T>(data: T): T {
  if (Array.isArray(data)) return data.map(cleanSectionData) as T;
  if (data && typeof data === "object") {
    return Object.fromEntries(
      Object.entries(data as Record<string, unknown>).map(([k, v]) => [k, k === "html" && typeof v === "string" ? cleanHtml(v) : cleanSectionData(v)]),
    ) as T;
  }
  return data;
}
