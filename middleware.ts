import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { BASE_PATH, getSafeNextPath } from "@/lib/auth-urls";
import { getSessionCookieOptions } from "@/lib/supabase/cookie-options";
import { SESSION_ONLY_COOKIE } from "@/lib/supabase/session";

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const routePath =
    BASE_PATH && (pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`))
      ? pathname.slice(BASE_PATH.length) || "/"
      : pathname;
  const isGuestOnlyRoute =
    routePath === "/login" || routePath === "/register";

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    if (isGuestOnlyRoute) {
      return NextResponse.next({ request });
    }
    if (isApiRoute(routePath)) {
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
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          const responseOptions =
            sessionOnly && options.maxAge !== 0
              ? getSessionCookieOptions(options)
              : options;
          response.cookies.set(name, value, responseOptions);
        });
        Object.entries(headers).forEach(([name, value]) => {
          response.headers.set(name, value);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isGuestOnlyRoute && user) {
    const destination = new URL(
      `${BASE_PATH}${getSafeNextPath(request.nextUrl.searchParams.get("next"))}`,
      request.url,
    );
    return redirectWithAuthCookies(destination, response);
  }

  if (isGuestOnlyRoute) {
    return response;
  }

  if (!user) {
    if (isApiRoute(routePath)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const redirectResponse = redirectToLogin(request, routePath);
    copyAuthResponseState(response, redirectResponse);
    return redirectResponse;
  }

  return response;
}

function isApiRoute(routePath: string) {
  return routePath === "/api" || routePath.startsWith("/api/");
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

function redirectWithAuthCookies(url: URL, response: NextResponse) {
  const redirectResponse = NextResponse.redirect(url);
  copyAuthResponseState(response, redirectResponse);
  return redirectResponse;
}

function copyAuthResponseState(source: NextResponse, destination: NextResponse) {
  source.cookies.getAll().forEach((cookie) => {
    destination.cookies.set(cookie);
  });
  for (const headerName of ["cache-control", "expires", "pragma"]) {
    const value = source.headers.get(headerName);
    if (value) destination.headers.set(headerName, value);
  }
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/dashboard/:path*",
    "/raw-material/:path*",
    "/ai-optimization/:path*",
    "/quality-prediction/:path*",
    "/batch-monitoring/:path*",
    "/material-traceability/:path*",
    "/api/:path*",
  ],
};
