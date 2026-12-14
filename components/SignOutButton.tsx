"use client";

import { useState } from "react";
import { LogOut, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { setRememberMePreference } from "@/lib/supabase/session";

export function SignOutButton() {
  const { text } = useLanguage();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setError("");
    setIsLoading(true);
    try {
      const { error: authError } =
        await createBrowserSupabaseClient().auth.signOut();
      if (authError) throw authError;
      setRememberMePreference(true);
      router.replace("/login");
      router.refresh();
    } catch (signOutError) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : text.signOutError,
      );
      setIsLoading(false);
    }
  }

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={signOut}
        disabled={isLoading}
        aria-label={isLoading ? text.signingOut : text.signOut}
        title={isLoading ? text.signingOut : text.signOut}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-light-on-surface-variant transition-colors hover:bg-light-surface-container hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-60"
      >
        {isLoading ? (
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
      {error && (
        <span
          role="alert"
          className="absolute right-0 top-full z-30 mt-2 w-64 rounded border border-light-error bg-light-error-container p-2 text-xs text-light-on-error-container shadow"
        >
          {error}
        </span>
      )}
    </span>
  );
}
