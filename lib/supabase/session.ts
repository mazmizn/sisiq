export const SESSION_ONLY_COOKIE = "sisiq-session-only";

export function setRememberMePreference(rememberMe: boolean) {
  if (typeof document === "undefined") return;

  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  if (rememberMe) {
    document.cookie = `${SESSION_ONLY_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  } else {
    document.cookie = `${SESSION_ONLY_COOKIE}=1; Path=/; SameSite=Lax${secure}`;
  }
}
