import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { createServerClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";
import { AUTH_COOKIE_OPTIONS } from "./cookies";

/** Per-request client bound to the signed-in user's session cookie (RLS applies as that user). */
export async function serverClient() {
  // Session handling reads the clock (token expiry). With Cache Components, a background prefetch
  // prerender must not run it: io() suspends during prerendering and resolves instantly at request time.
  // Without this, the failed clock read made supabase treat the session as invalid and clear the cookie.
  await io();
  const { url, anonKey } = supabaseEnv();
  const store = await cookies();
  return createServerClient(url, anonKey, {
    cookieOptions: AUTH_COOKIE_OPTIONS,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: cookies are read-only there; proxy.ts refreshes sessions.
        }
      },
    },
  });
}
