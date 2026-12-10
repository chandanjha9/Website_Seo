/** Strips characters that have meaning in PostgREST filter strings / LIKE patterns from a search box value. */
export const safeSearch = (q: unknown, max = 100) => (typeof q === "string" ? q.trim().replace(/[%,()"\\*:_]/g, "").slice(0, max) : "");
