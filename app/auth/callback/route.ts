import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { BASE_PATH, getSafeNextPath } from "@/lib/auth-urls";
import { getSessionCookieOptions } from "@/lib/supabase/cookie-options";
import { SESSION_ONLY_COOKIE } from "@/lib/supabase/session";

const EMAIL_OTP_TYPES = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
] as const;

type EmailOtpType = (typeof EMAIL_OTP_TYPES)[number];

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const incomingError = getIncomingAuthError(searchParams);
  if (incomingError) {
    return callbackRedirect(request, "/login", incomingError);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return callbackRedirect(
      request,
      "/login",
      "Supabase authentication is not configured on the server.",
    );
  }

  const sessionOnly =
    request.cookies.get(SESSION_ONLY_COOKIE)?.value === "1";
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = getEmailOtpType(searchParams.get("type"));

  if (!code && !tokenHash) {
    return callbackRedirect(
      request,
      "/login",
      "The confirmation link is missing its verification code.",
    );
  }
  if (!code && !otpType) {
    return callbackRedirect(
      request,
      "/login",
      "The confirmation link has a missing or unsupported verification type.",
    );
  }

  const redirectResponse = callbackRedirect(
    request,
    getSafeNextPath(searchParams.get("next")),
  );
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          const responseOptions =
            sessionOnly && options.maxAge !== 0
              ? getSessionCookieOptions(options)
              : options;
          redirectResponse.cookies.set(name, value, responseOptions);
        });
        Object.entries(headers).forEach(([name, value]) => {
          redirectResponse.headers.set(name, value);
        });
      },
    },
  });

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return callbackErrorRedirect(request, error.message, redirectResponse);
    }
  } else if (tokenHash && otpType) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    });
    if (error) {
      return callbackErrorRedirect(request, error.message, redirectResponse);
    }
  }

  return redirectResponse;
}

function getEmailOtpType(value: string | null): EmailOtpType | undefined {
  return EMAIL_OTP_TYPES.find((type) => type === value);
}

function getIncomingAuthError(searchParams: URLSearchParams): string | undefined {
  for (const key of ["error_description", "error_code", "error"]) {
    const message = searchParams.get(key)?.trim();
    if (message) return normalizeAuthError(message);
  }
  return undefined;
}

function callbackErrorRedirect(
  request: NextRequest,
  message: string,
  response: NextResponse,
) {
  const errorResponse = callbackRedirect(request, "/login", message);
  copyAuthResponseState(response, errorResponse);
  return errorResponse;
}

function callbackRedirect(
  request: NextRequest,
  path: string,
  errorMessage?: string,
) {
  const redirectUrl = new URL(
    `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`,
    request.url,
  );
  if (errorMessage) {
    redirectUrl.searchParams.set("auth_error", "1");
    redirectUrl.searchParams.set(
      "auth_error_description",
      normalizeAuthError(errorMessage),
    );
  }
  if (path === "/login") {
    redirectUrl.searchParams.set(
      "next",
      getSafeNextPath(request.nextUrl.searchParams.get("next")),
    );
  }
  return NextResponse.redirect(redirectUrl);
}

function normalizeAuthError(message: string) {
  return message.replace(/[\r\n\t]+/g, " ").trim().slice(0, 240);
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
