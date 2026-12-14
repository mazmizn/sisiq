"use client";

import {
  createBrowserClient,
  parseCookieHeader,
  serializeCookieHeader,
} from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSessionCookieOptions } from "@/lib/supabase/cookie-options";
import { SESSION_ONLY_COOKIE } from "@/lib/supabase/session";

let browserClient: SupabaseClient | null = null;

export function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function createBrowserSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required.",
    );
  }

  browserClient ??= createBrowserClient(url, anonKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(document.cookie);
      },
      setAll(cookiesToSet) {
        const sessionOnly = parseCookieHeader(document.cookie).some(
          ({ name, value }) =>
            name === SESSION_ONLY_COOKIE && value === "1",
        );
        cookiesToSet.forEach(({ name, value, options }) => {
          document.cookie = serializeCookieHeader(
            name,
            value,
            sessionOnly ? getSessionCookieOptions(options) : options,
          );
        });
      },
    },
  });
  return browserClient;
}

export async function getSupabaseAccessToken(): Promise<string> {
  const { data, error } = await createBrowserSupabaseClient().auth.getSession();
  if (error) throw error;
  if (!data.session?.access_token) {
    throw new Error("Masuk ke SISIQ AI terlebih dahulu.");
  }
  return data.session.access_token;
}
