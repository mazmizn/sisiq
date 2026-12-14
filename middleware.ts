import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { BASE_PATH, getSafeNextPath } from "@/lib/auth-urls";
import { SESSION_ONLY_COOKIE } from "@/lib/supabase/session";

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const routePath =
    BASE_PATH && (pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`))
      ? pathname.slice(BASE_PATH.length) || "/"
      : pathname;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    if (routePath.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication is not configured" },
        { status: 503 },
      );
    }
    return redirectToLogin(request, routePath);
  }

  let response = NextResponse.next({ request });
  const sessionOnly =
    request.cookies.get(SESSION_ONLY_COOKIE)?.value === "1";
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          const responseOptions =
            sessionOnly && options.maxAge !== 0
              ? { ...options, maxAge: undefined }
              : options;
          response.cookies.set(name, value, responseOptions);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (routePath.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return redirectToLogin(request, routePath);
  }

  return response;
}

function redirectToLogin(request: NextRequest, routePath: string) {
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  loginUrl.search = "";
  loginUrl.searchParams.set(
    "next",
    getSafeNextPath(`${routePath}${request.nextUrl.search}`),
  );
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/raw-material/:path*",
    "/ai-optimization/:path*",
    "/quality-prediction/:path*",
    "/batch-monitoring/:path*",
    "/material-traceability/:path*",
    "/api/:path*",
  ],
};
