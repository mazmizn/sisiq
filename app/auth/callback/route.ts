import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { BASE_PATH, getSafeNextPath } from "@/lib/auth-urls";
import { SESSION_ONLY_COOKIE } from "@/lib/supabase/session";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!code || !supabaseUrl || !supabaseAnonKey) {
    return callbackRedirect(request, "/login", true);
  }

  const cookieStore = await cookies();
  const sessionOnly =
    cookieStore.get(SESSION_ONLY_COOKIE)?.value === "1";
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          const responseOptions =
            sessionOnly && options.maxAge !== 0
              ? { ...options, maxAge: undefined }
              : options;
          cookieStore.set(name, value, responseOptions);
        });
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return callbackRedirect(request, "/login", true);

  const nextPath = getSafeNextPath(request.nextUrl.searchParams.get("next"));
  return callbackRedirect(request, nextPath, false);
}

function callbackRedirect(
  request: NextRequest,
  path: string,
  hasError: boolean,
) {
  const redirectUrl = new URL(
    `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`,
    request.url,
  );
  if (hasError) redirectUrl.searchParams.set("auth_error", "1");
  return NextResponse.redirect(redirectUrl);
}
