"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { copy, Copy, Language } from "@/lib/sisiq-i18n";

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  text: Copy;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  children,
  initialLanguage,
}: {
  children: React.ReactNode;
  initialLanguage: Language;
}) {
  const [language, updateLanguage] = useState(initialLanguage);

  const setLanguage = (nextLanguage: Language) => {
    updateLanguage(nextLanguage);
    document.cookie = `sisiq-language=${nextLanguage}; Path=/; Max-Age=31536000; SameSite=Lax`;
    document.documentElement.lang = nextLanguage;
  };

  const value = useMemo(
    () => ({ language, setLanguage, text: copy[language] }),
    [language],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return value;
}
