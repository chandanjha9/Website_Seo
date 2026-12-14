import { NextResponse, after, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { decideRoute, isMaintenanceOn } from "@/lib/routing/route-index";
import { AUTH_COOKIE_OPTIONS } from "@/lib/supabase/cookies";

/**
 * Runs before rendering:
 *  1. Supabase session refresh + /admin guard (signed-in staff only; permissions checked again in the admin layout + RLS)
 *  2. Maintenance mode → HTTP 503 for visitors (staff bypass)
 *  3. Admin-managed 301/302 redirects, disabled pages, real HTTP 404 for unknown URLs
 */
const NOT_FOUND_PATH = "/page-not-found";
const LOGIN_PATHS = ["/control-panel-access", "/staff-access"];

async function notFoundResponse(request: NextRequest) {
  // Client-side navigations (RSC payload requests) just get the not-found route rendered.
  if (request.headers.get("rsc")) return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  const res = await fetch(new URL(NOT_FOUND_PATH, request.url), {
    headers: { "x-internal-404": "1", accept: request.headers.get("accept") ?? "text/html" },
  });
  return new Response(res.body, {
    status: 404,
    headers: { "content-type": res.headers.get("content-type") ?? "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

/** Creates a Supabase client bound to the request/response cookies and returns the user (if any). */
async function getSessionUser(request: NextRequest, response: NextResponse) {
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookieOptions: AUTH_COOKIE_OPTIONS,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  return data?.claims ?? null;
}

const hasAuthCookie = (request: NextRequest) => request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ---- Admin area & login pages: refresh session, guard /admin ----
  if (pathname.startsWith("/admin") || pathname.startsWith("/preview") || LOGIN_PATHS.includes(pathname)) {
    const response = NextResponse.next({ request });
    const user = await getSessionUser(request, response);
    if ((pathname.startsWith("/admin") || pathname.startsWith("/preview")) && !user) {
      const login = new URL("/staff-access", request.url);
      login.searchParams.set("next", pathname);
      return NextResponse.redirect(login);
    }
    response.headers.set("x-robots-tag", "noindex, nofollow");
    response.headers.set("cache-control", "private, no-store");
    return response;
  }

  if (pathname === "/maintenance") return NextResponse.next();
  if (pathname === NOT_FOUND_PATH) {
    return request.headers.get("x-internal-404") ? NextResponse.next() : notFoundResponse(request);
  }

  // ---- Maintenance mode (public pages only; signed-in staff bypass) ----
  if (!pathname.startsWith("/api") && !pathname.startsWith("/_next") && (await isMaintenanceOn())) {
    let bypass = false;
    if (hasAuthCookie(request)) {
      const res = NextResponse.next({ request });
      bypass = Boolean(await getSessionUser(request, res));
    }
    if (!bypass) {
      if (request.headers.get("rsc")) return NextResponse.rewrite(new URL("/maintenance", request.url));
      const page = await fetch(new URL("/maintenance", request.url), { headers: { "x-internal-404": "1" } });
      return new Response(page.body, {
        status: 503,
        headers: { "content-type": "text/html; charset=utf-8", "retry-after": "3600", "cache-control": "no-store" },
      });
    }
  }

  const decision = await decideRoute(pathname);
  switch (decision.kind) {
    case "redirect": {
      const target = decision.destination.startsWith("/")
        ? new URL(decision.destination + request.nextUrl.search, request.url)
        : new URL(decision.destination);
      if (decision.source) {
        const source = decision.source;
        // Count the hit after responding (never slows the redirect down).
        after(async () => {
          const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
          await db.rpc("record_redirect_hit", { p_source: source });
        });
      }
      return NextResponse.redirect(target, decision.status);
    }
    case "not_found":
      return notFoundResponse(request);
    default:
      return NextResponse.next();
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|(?:robots\\.txt|sitemap\\.xml|google[a-z0-9]+\\.html)$|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|css|js|woff2?)$).*)"],
};
