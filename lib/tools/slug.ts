/** Pure slug helper (shared by the URL Slug Generator tool and tests). */
const SLUG_STOP = new Set("a an the and or but of in on at to for with by is are was were be from as".split(" "));

export function slugify(input: string, opts: { removeStop: boolean; maxLength: number; separator: "-" | "_" }) {
  let words = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter(Boolean);
  if (opts.removeStop && words.length > 2) words = words.filter((w) => !SLUG_STOP.has(w));
  let slug = words.join(opts.separator);
  if (slug.length > opts.maxLength) slug = slug.slice(0, opts.maxLength).replace(new RegExp(`\\${opts.separator}[^\\${opts.separator}]*$`), "");
  return slug;
}
