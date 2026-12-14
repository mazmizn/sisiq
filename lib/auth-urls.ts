export const BASE_PATH =
  process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/+$/, "") ?? "/sisiq";

const SAFE_APP_PATHS = [
  "/dashboard",
  "/reset-password",
  "/raw-material",
  "/ai-optimization",
  "/quality-prediction",
  "/batch-monitoring",
  "/material-traceability",
];

export function getSafeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/dashboard";
  }

  try {
    const url = new URL(value, "https://sisiq.invalid");
    if (url.origin !== "https://sisiq.invalid") return "/dashboard";

    let pathname = url.pathname;
    if (BASE_PATH && pathname.startsWith(`${BASE_PATH}/`)) {
      pathname = pathname.slice(BASE_PATH.length);
    }

    const isSafeAppPath = SAFE_APP_PATHS.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    );
    if (!isSafeAppPath) return "/dashboard";

    return `${pathname}${url.search}${url.hash}`;
  } catch {
    return "/dashboard";
  }
}

export function getAuthCallbackUrl(
  origin: string,
  nextPath: string,
): string {
  const callbackUrl = new URL(`${BASE_PATH}/auth/callback`, origin);
  callbackUrl.searchParams.set("next", getSafeNextPath(nextPath));
  return callbackUrl.toString();
}

