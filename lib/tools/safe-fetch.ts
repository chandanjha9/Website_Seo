import "server-only";
import dns from "node:dns";
import net from "node:net";
import { Agent, fetch as undiciFetch } from "undici";

/**
 * SSRF-safe fetch for user-supplied URLs (SEO tools).
 * - only http/https on ports 80/443
 * - every DNS answer is checked at CONNECT time (defeats DNS rebinding): private, loopback,
 *   link-local, CGNAT, multicast and metadata addresses are refused
 * - manual redirects (max 5), each re-validated
 * - response body capped (default 3 MB) and 10 s timeout
 */

export class FetchBlockedError extends Error {}

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224
    );
  }
  const v = ip.toLowerCase();
  if (v === "::" || v === "::1") return true;
  if (v.startsWith("::ffff:")) return isPrivateIp(v.slice(7));
  return v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb") || v.startsWith("ff");
}

const agent = new Agent({
  connect: {
    timeout: 8_000,
    lookup(hostname, options, cb) {
      dns.lookup(hostname, { all: true }, (err, addrs) => {
        if (err) return cb(err, "", 4);
        const list = addrs as dns.LookupAddress[];
        const bad = list.find((a) => isPrivateIp(a.address));
        if (bad || list.length === 0) return cb(new FetchBlockedError(`Blocked address for ${hostname}`), "", 4);
        // undici may ask for all addresses
        if ((options as { all?: boolean }).all) return (cb as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, list);
        cb(null, list[0].address, list[0].family);
      });
    },
  },
  headersTimeout: 10_000,
  bodyTimeout: 10_000,
});

export function normalizeInputUrl(input: string): URL {
  let s = input.trim();
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    throw new FetchBlockedError("Enter a valid website address, e.g. example.com");
  }
  if (!["http:", "https:"].includes(u.protocol)) throw new FetchBlockedError("Only http(s) URLs are supported.");
  if (u.port && !["80", "443"].includes(u.port)) throw new FetchBlockedError("Only standard ports (80/443) are allowed.");
  if (u.username || u.password) throw new FetchBlockedError("URLs with credentials are not allowed.");
  if (net.isIP(u.hostname.replace(/^\[|\]$/g, "")) && isPrivateIp(u.hostname.replace(/^\[|\]$/g, ""))) throw new FetchBlockedError("Private addresses are not allowed.");
  if (!u.hostname.includes(".") || /\.(local|internal|localhost)$/i.test(u.hostname)) throw new FetchBlockedError("Enter a public website address.");
  u.hash = "";
  return u;
}

export interface FetchResult {
  url: string; // final URL after redirects
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  body: string;
  redirects: { from: string; to: string; status: number }[];
  timeMs: number;
  bytes: number;
  truncated: boolean;
}

export async function safeFetch(
  input: string | URL,
  opts: { method?: "GET" | "HEAD"; maxBytes?: number; maxRedirects?: number; accept?: string } = {},
): Promise<FetchResult> {
  const { method = "GET", maxBytes = 3 * 1024 * 1024, maxRedirects = 5, accept = "text/html,application/xhtml+xml,*/*;q=0.8" } = opts;
  let url = typeof input === "string" ? normalizeInputUrl(input) : input;
  const redirects: FetchResult["redirects"] = [];
  const started = Date.now();
  for (let hop = 0; ; hop++) {
    const res = await undiciFetch(url, {
      method,
      redirect: "manual",
      dispatcher: agent,
      headers: { "user-agent": "Mozilla/5.0 (compatible; SEOToolsBot/1.0; +https://example.com/tools)", accept, "accept-language": "en" },
      signal: AbortSignal.timeout(12_000),
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      if (hop >= maxRedirects) throw new FetchBlockedError("Too many redirects.");
      const next = normalizeInputUrl(new URL(res.headers.get("location")!, url).toString());
      redirects.push({ from: url.toString(), to: next.toString(), status: res.status });
      await res.body?.cancel();
      url = next;
      continue;
    }
    let bytes = 0;
    let truncated = false;
    const chunks: Uint8Array[] = [];
    if (method === "GET" && res.body) {
      for await (const chunk of res.body) {
        bytes += chunk.byteLength;
        if (bytes > maxBytes) {
          truncated = true;
          break;
        }
        chunks.push(chunk);
      }
    }
    const body = Buffer.concat(chunks).toString("utf8");
    return {
      url: url.toString(),
      status: res.status,
      ok: res.ok,
      headers: Object.fromEntries(res.headers.entries()),
      body,
      redirects,
      timeMs: Date.now() - started,
      bytes,
      truncated,
    };
  }
}

/** Runs async tasks with a concurrency limit and an overall deadline. */
export async function pool<T, R>(items: T[], limit: number, deadline: number, fn: (item: T) => Promise<R>): Promise<(R | undefined)[]> {
  const out: (R | undefined)[] = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length && Date.now() < deadline) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}
