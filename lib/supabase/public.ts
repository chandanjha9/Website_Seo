import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

/**
 * Anonymous, cookie-less client for public content reads inside `use cache` functions.
 * Subject to RLS: only published / enabled rows are visible.
 */
export function publicClient() {
  const { url, anonKey } = supabaseEnv();
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
