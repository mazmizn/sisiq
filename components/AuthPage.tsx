"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Eye, EyeOff, LoaderCircle, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SisiqBrand } from "@/components/SisiqBrand";
import { SisiqWaves } from "@/components/SisiqWaves";
import { useLanguage } from "@/components/LanguageProvider";
import { getAuthCallbackUrl, getSafeNextPath } from "@/lib/auth-urls";
import {
  createBrowserSupabaseClient,
  hasSupabaseConfig,
} from "@/lib/supabase/client";
import { setRememberMePreference } from "@/lib/supabase/session";

export type AuthMode = "login" | "register" | "forgot" | "reset";

export function AuthPage({
  mode,
  nextPath = "/dashboard",
  initialNotice,
  showCallbackError = false,
  callbackErrorMessage,
}: {
  mode: AuthMode;
  nextPath?: string;
  initialNotice?: "passwordUpdated";
  showCallbackError?: boolean;
  callbackErrorMessage?: string;
}) {
  const { text } = useLanguage();
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(
    initialNotice === "passwordUpdated" ? text.passwordUpdated : "",
  );

  const title = {
    login: text.loginTitle,
    register: text.registerTitle,
    forgot: text.forgotTitle,
    reset: text.resetTitle,
  }[mode];
  const safeReturnPath = getSafeNextPath(nextPath);
  const loginHref = `/login?next=${encodeURIComponent(safeReturnPath)}`;
  const subtitle = {
    login: text.loginSubtitle,
    register: text.registerSubtitle,
    forgot: text.forgotSubtitle,
    reset: text.resetSubtitle,
  }[mode];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!email.trim() && (mode === "login" || mode === "register" || mode === "forgot")) {
      setError(text.requiredFields);
      return;
    }
    if ((mode === "login" || mode === "register" || mode === "reset") && !password) {
      setError(text.requiredFields);
      return;
    }
    if ((mode === "register" || mode === "reset") && password.length < 8) {
      setError(text.passwordTooShort);
      return;
    }
    if (
      (mode === "register" || mode === "reset") &&
      (!/[a-zA-Z]/.test(password) || !/\d/.test(password))
    ) {
      setError(text.passwordTooWeak);
      return;
    }
    if ((mode === "register" || mode === "reset") && password !== confirmation) {
      setError(text.passwordsMismatch);
      return;
    }
    if (!hasSupabaseConfig()) {
      setError(text.authNotConfigured);
      return;
    }

    setIsLoading(true);
    try {
      const shouldRememberSession = mode === "login" ? rememberMe : true;
      setRememberMePreference(shouldRememberSession);
      const supabase = createBrowserSupabaseClient();
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        router.replace(getSafeNextPath(nextPath));
        router.refresh();
      } else if (mode === "register") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: getAuthCallbackUrl(
              process.env.NEXT_PUBLIC_SITE_URL || window.location.origin,
              getSafeNextPath(nextPath),
            ),
          },
        });
        if (authError) throw authError;
        if (data.session) {
          router.replace(getSafeNextPath(nextPath));
          router.refresh();
        } else {
          setNotice(text.verificationSent);
        }
      } else if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: getAuthCallbackUrl(
              process.env.NEXT_PUBLIC_SITE_URL || window.location.origin,
              `/reset-password?next=${encodeURIComponent(getSafeNextPath(nextPath))}`,
            ),
          },
        );
        if (authError) throw authError;
        setNotice(text.resetEmailSent);
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        router.replace(
          `/login?password_updated=1&next=${encodeURIComponent(safeReturnPath)}`,
        );
        router.refresh();
      }
    } catch (authError) {
      setError(
        authError instanceof Error ? authError.message : text.authGenericError,
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError("");
    setNotice("");
    if (!hasSupabaseConfig()) {
      setError(text.authNotConfigured);
      return;
    }

    setIsLoading(true);
    try {
      setRememberMePreference(mode === "login" ? rememberMe : true);
      const { error: authError } = await createBrowserSupabaseClient().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: getAuthCallbackUrl(
            process.env.NEXT_PUBLIC_SITE_URL || window.location.origin,
            getSafeNextPath(nextPath),
          ),
          queryParams: { prompt: "select_account" },
        },
      });
      if (authError) throw authError;
    } catch (authError) {
      setError(
        authError instanceof Error ? authError.message : text.authGenericError,
      );
      setIsLoading(false);
    }
  }

  const passwordInputId = mode === "reset" ? "new-password" : "password";
  const showGoogle = mode === "login" || mode === "register";
  const submitLabel = {
    login: text.submitLogin,
    register: text.submitRegister,
    forgot: text.submitForgot,
    reset: text.submitReset,
  }[mode];
  const loadingLabel = {
    login: text.submittingLogin,
    register: text.submittingRegister,
    forgot: text.submittingForgot,
    reset: text.submittingReset,
  }[mode];

  return (
    <div className="auth-wave relative isolate min-h-screen overflow-hidden px-5 pb-8 pt-5 sm:px-8">
      <SisiqWaves variant="auth" className="auth-wave-art z-0" />
      <header className="relative z-10 mx-auto flex max-w-[1440px] items-center justify-between">
        <Link
          href="/"
          className="inline-flex min-h-8 items-center gap-2 rounded-full bg-sisiq-navy-950/20 px-3 text-[10px] font-medium text-white transition-colors hover:bg-sisiq-navy-950/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span aria-hidden="true">←</span>
          {text.authBack}
        </Link>
        <LanguageSwitcher />
      </header>

      <motion.main
        className="relative z-10 mx-auto flex w-full max-w-[360px] flex-col items-center pb-8 pt-1 sm:pt-2"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.5, ease: "easeOut" }}
      >
        <div className="mb-[76px] flex w-full flex-col items-center text-center sm:mb-[102px]">
          <SisiqBrand inverse stacked />
          <p className="mt-2 max-w-full rounded-full bg-sisiq-navy-900/80 px-3 py-1 text-center text-[9px] text-white/85">
            {text.authPlatformDescription}
          </p>
        </div>
        <motion.section
          className="auth-card w-full rounded-[20px] border border-sisiq-blue-700/15 bg-white px-6 py-6 sm:px-6 sm:py-6"
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.42,
            delay: shouldReduceMotion ? 0 : 0.08,
            ease: "easeOut",
          }}
        >
          <div className="mb-5 text-center">
            <h1 className="text-[18px] font-semibold tracking-tight text-sisiq-navy-950">
              {title}
            </h1>
            <p className="mt-1 text-[9px] leading-4 text-sisiq-slate-600">{subtitle}</p>
          </div>

          {showCallbackError && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800"
            >
              {callbackErrorMessage || text.callbackError}
            </motion.p>
          )}
          {notice && (
            <motion.p
              role="status"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
              className="mb-4 rounded-xl border border-sisiq-blue-700/20 bg-sisiq-blue-700/5 px-4 py-3 text-sm leading-5 text-sisiq-navy-900"
            >
              {notice}
            </motion.p>
          )}
          {error && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800"
            >
              {error}
            </motion.p>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {(mode === "login" || mode === "register" || mode === "forgot") && (
              <div>
                <label htmlFor="email" className="mb-1.5 block text-[9px] font-semibold text-sisiq-navy-900">
                  {text.email}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder={text.emailPlaceholder}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="min-h-9 w-full rounded-full border border-blue-100 bg-sisiq-slate-50 px-3 text-[10px] text-sisiq-navy-950 outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-sisiq-slate-500 hover:border-sisiq-blue-700/30 focus:border-sisiq-blue-700 focus:bg-white focus:ring-4 focus:ring-sisiq-blue-700/10"
                />
              </div>
            )}

            {(mode === "login" || mode === "register" || mode === "reset") && (
              <div>
                <label htmlFor={passwordInputId} className="mb-1.5 block text-[9px] font-semibold text-sisiq-navy-900">
                  {mode === "reset" ? text.newPassword : text.password}
                </label>
                <div className="relative">
                  <input
                    id={passwordInputId}
                    name={passwordInputId}
                    type={passwordVisible ? "text" : "password"}
                    autoComplete={
                      mode === "login"
                        ? "current-password"
                        : mode === "register"
                          ? "new-password"
                          : "new-password"
                    }
                    minLength={mode === "login" ? undefined : 8}
                    required
                    placeholder={mode === "login" ? text.passwordPlaceholder : undefined}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="min-h-9 w-full rounded-full border border-blue-100 bg-sisiq-slate-50 px-3 pr-10 text-[10px] text-sisiq-navy-950 outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-sisiq-slate-500 hover:border-sisiq-blue-700/30 focus:border-sisiq-blue-700 focus:bg-white focus:ring-4 focus:ring-sisiq-blue-700/10"
                  />
                  <button
                    type="button"
                    onClick={() => setPasswordVisible((visible) => !visible)}
                    aria-label={passwordVisible ? text.hidePassword : text.showPassword}
                    className="absolute inset-y-0 right-0 inline-flex w-9 items-center justify-center rounded-r-full text-sisiq-slate-500 transition-colors hover:text-sisiq-blue-700 focus-visible:outline-2 focus-visible:outline-sisiq-blue-700"
                  >
                    {passwordVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {(mode === "register" || mode === "reset") && (
                  <p className="mt-1 text-[9px] leading-4 text-sisiq-slate-500">
                    {text.passwordRequirements}
                  </p>
                )}
              </div>
            )}

            {(mode === "register" || mode === "reset") && (
              <div>
                <label htmlFor="confirm-password" className="mb-1.5 block text-[9px] font-semibold text-sisiq-navy-900">
                  {text.confirmPassword}
                </label>
                <input
                  id="confirm-password"
                  name="confirm-password"
                  type={passwordVisible ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  className="min-h-9 w-full rounded-full border border-blue-100 bg-sisiq-slate-50 px-3 text-[10px] text-sisiq-navy-950 outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-sisiq-slate-500 hover:border-sisiq-blue-700/30 focus:border-sisiq-blue-700 focus:bg-white focus:ring-4 focus:ring-sisiq-blue-700/10"
                />
              </div>
            )}

            {mode === "login" && (
              <div className="flex min-h-5 items-center justify-between gap-3 pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[9px] text-sisiq-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="h-3.5 w-3.5 rounded border-sisiq-slate-300 accent-sisiq-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sisiq-blue-700"
                  />
                  {text.rememberMe}
                </label>
                <Link
                  href={`/forgot-password?next=${encodeURIComponent(safeReturnPath)}`}
                  className="inline-flex min-h-8 items-center text-[9px] font-semibold text-sisiq-blue-700 transition-colors hover:text-sisiq-blue-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sisiq-blue-700"
                >
                  {text.forgotPassword}
                </Link>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-full bg-sisiq-blue-700 px-4 text-[10px] font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-sisiq-blue-800 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sisiq-blue-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isLoading && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {!isLoading && mode === "login" && <LogIn className="h-3.5 w-3.5" aria-hidden="true" />}
              {isLoading ? loadingLabel : submitLabel}
            </button>
          </form>

          {mode === "login" && (
            <Link
              href={`/register?next=${encodeURIComponent(safeReturnPath)}`}
              className="mt-2 inline-flex min-h-8 w-full items-center justify-center rounded-full bg-[#E4F4FE] px-4 text-[10px] font-semibold text-sisiq-navy-900 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#D5EDFC] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sisiq-blue-700 active:translate-y-0"
            >
              {text.createAccount}
            </Link>
          )}

          {showGoogle && (
            <>
              <div className="my-4 flex items-center gap-3 text-[9px] text-sisiq-slate-500">
                <span className="h-px flex-1 bg-sisiq-slate-200" />
                <span>{text.orContinueWith}</span>
                <span className="h-px flex-1 bg-sisiq-slate-200" />
              </div>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="inline-flex min-h-9 w-full items-center justify-center gap-3 rounded-full border border-sisiq-slate-300 bg-white px-4 text-[10px] font-semibold text-sisiq-slate-800 transition-all duration-200 hover:-translate-y-0.5 hover:border-sisiq-blue-700/30 hover:bg-sisiq-slate-50 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sisiq-blue-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-65"
              >
                <GoogleMark />
                {text.continueWithGoogle}
              </button>
            </>
          )}

          <div className="mt-4 text-center text-[10px] text-sisiq-slate-600">
            {(mode === "register" || mode === "forgot" || mode === "reset") && (
              <>
              {mode === "register" ? text.haveAccount : null}{" "}
                <Link
                href={loginHref}
                className="font-semibold text-sisiq-blue-700 transition-colors hover:underline"
                >
                {text.backToLogin}
              </Link>
              </>
            )}
          </div>

          {mode === "login" && (
            <p className="mt-4 text-center text-[9px] leading-4 text-sisiq-slate-500">
              <span className="font-semibold text-sisiq-navy-900">{text.needHelp}</span>{" "}
              {text.helpHint}
            </p>
          )}
        </motion.section>
      </motion.main>

      <footer className="relative z-10 mx-auto max-w-7xl pt-2 text-center text-xs text-sisiq-slate-600">
        {text.authFooter}
      </footer>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.91 3.27-4.73 3.27-8.1Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.15a11 11 0 0 0 0 9.9l3.69-2.84Z" />
      <path fill="#EA4335" d="M12 4.36c1.62 0 3.07.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0A11 11 0 0 0 2.15 7.05l3.69 2.84C6.71 7.29 9.14 4.36 12 4.36Z" />
    </svg>
  );
}
