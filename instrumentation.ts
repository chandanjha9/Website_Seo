/**
 * Runs once when the Next.js server starts.
 *
 * Keep-alive for Render's free plan: a free instance sleeps after ~15 minutes without inbound
 * traffic. While the server is awake it pings its own public URL every few minutes; the request
 * goes out through Render's edge and back in, so Render counts it as traffic and the instance
 * never goes idle. (A sleeping server can't run code, so this only keeps an awake server awake;
 * after a restart it starts again automatically. The GitHub Actions workflow is a backup.)
 *
 * Active only on Render (RENDER=true) or when KEEP_ALIVE_URL is set. Env options:
 *   KEEP_ALIVE_URL      base URL to ping (default: RENDER_EXTERNAL_URL, set by Render)
 *   KEEP_ALIVE_MINUTES  interval in minutes (default 10; "0" disables)
 */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const base = (process.env.KEEP_ALIVE_URL || (process.env.RENDER ? process.env.RENDER_EXTERNAL_URL : "") || "").replace(/\/+$/, "");
  const minutes = Number(process.env.KEEP_ALIVE_MINUTES ?? 10);
  if (!base || !Number.isFinite(minutes) || minutes <= 0) return;

  const url = `${base}/api/health`;
  const ping = async () => {
    try {
      const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
      if (!res.ok) console.warn(`[keep-alive] ${url} → HTTP ${res.status}`);
    } catch (e) {
      console.warn(`[keep-alive] ${url} failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  // First ping a minute after start-up, then on a fixed interval. unref() never keeps the process alive on shutdown.
  setTimeout(ping, 60_000).unref();
  setInterval(ping, Math.max(1, minutes) * 60_000).unref();
  console.log(`[keep-alive] pinging ${url} every ${minutes} min`);
}
