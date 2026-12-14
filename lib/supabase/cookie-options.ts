import type { CookieOptions } from "@supabase/ssr";

export function getSessionCookieOptions(options: CookieOptions): CookieOptions {
  if (options.maxAge === 0) return options;
  return { ...options, maxAge: undefined, expires: undefined };
}
