"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SESSION_ONLY_COOKIE } from "@/lib/supabase/session";

let browserClient: SupabaseClient | null = null;

export function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function createBrowserSupabaseClient(rememberMe = true): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required.",
    );
  }

  if (!rememberMe) {
    return createBrowserClient(url, anonKey, {
      isSingleton: false,
      cookies: {
        getAll() {
          return document.cookie
            .split(/;\s*/)
            .filter(Boolean)
            .map((cookie) => {
              const separator = cookie.indexOf("=");
              return {
                name: cookie.slice(0, separator),
                value: cookie.slice(separator + 1),
              };
            });
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            const attributes = [
              `${name}=${value}`,
              `Path=${options.path ?? "/"}`,
              `SameSite=${options.sameSite ?? "lax"}`,
            ];
            if (options.domain) attributes.push(`Domain=${options.domain}`);
            if (options.maxAge === 0) attributes.push("Max-Age=0");
            if (options.expires) {
              attributes.push(`Expires=${options.expires.toUTCString()}`);
            }
            if (options.secure || window.location.protocol === "https:") {
              attributes.push("Secure");
            }
            document.cookie = attributes.join("; ");
          });
        },
      },
    });
  }

  browserClient ??= createBrowserClient(url, anonKey);
  return browserClient;
}
