/**
 * Tiny health check for uptime monitors / keep-alive pings (e.g. every 5–10 minutes so a free
 * Render instance doesn't fall asleep). No database or page rendering — it answers instantly.
 */
export function GET() {
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}

export function HEAD() {
  return new Response(null, { status: 200, headers: { "Cache-Control": "no-store" } });
}
