/**
 * Auth cookie hardening. We never use the Supabase client in the browser, so the session cookie
 * can be httpOnly (not readable by JavaScript → not stealable via XSS). Staff sessions expire after 7 days.
 */
export const AUTH_COOKIE_OPTIONS = {
  path: "/",
  sameSite: "lax" as const,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" && !/^http:\/\/localhost/.test(process.env.NEXT_PUBLIC_SITE_URL ?? ""),
  maxAge: 7 * 24 * 60 * 60,
};
