import type { RedirectRule } from "@/lib/content/seed/redirects";

/** Normalises a path for matching: lowercase, single leading slash, no trailing slash, no query/hash. */
export function normalizePath(input: string): string {
  let p = input.trim();
  try {
    if (/^https?:\/\//i.test(p)) p = new URL(p).pathname;
  } catch {
    /* keep as-is */
  }
  p = p.split(/[?#]/)[0];
  p = "/" + p.replace(/^\/+/, "");
  p = p.replace(/\/{2,}/g, "/");
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p.toLowerCase();
}

export function isValidDestination(dest: string): boolean {
  if (dest.startsWith("/") && !dest.startsWith("//")) return true;
  try {
    const u = new URL(dest);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Validates a redirect against the existing set: valid destination, no self-redirect,
 * and no loop when following the chain (max 10 hops). Used by the admin form and,
 * in Phase 5, mirrored by a DB trigger so it can't be bypassed.
 */
export function validateRedirect(
  rule: Pick<RedirectRule, "id" | "sourcePath" | "destination">,
  existing: RedirectRule[],
): string | null {
  const source = normalizePath(rule.sourcePath);
  if (!isValidDestination(rule.destination)) return "Destination must be a path starting with / or an http(s) URL.";
  if (source === "/") return "The homepage cannot be redirected.";
  const isInternal = rule.destination.startsWith("/");
  if (isInternal && normalizePath(rule.destination) === source) return "A URL cannot redirect to itself.";
  if (existing.some((r) => r.id !== rule.id && normalizePath(r.sourcePath) === source)) return "A redirect for this source URL already exists.";

  const map = new Map(existing.filter((r) => r.isEnabled && r.id !== rule.id).map((r) => [normalizePath(r.sourcePath), r.destination]));
  map.set(source, rule.destination);
  let current = isInternal ? normalizePath(rule.destination) : null;
  const seen = new Set([source]);
  for (let hops = 0; current && hops < 10; hops++) {
    if (seen.has(current)) return "This redirect would create a loop.";
    seen.add(current);
    const next = map.get(current);
    current = next && next.startsWith("/") ? normalizePath(next) : null;
  }
  if (current) return "Redirect chain is too long (more than 10 hops).";
  return null;
}
