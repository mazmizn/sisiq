"use client";

import { useLanguage } from "@/components/LanguageProvider";

export function LanguageSwitcher() {
  const { language, setLanguage, text } = useLanguage();

  return (
    <div
      role="group"
      className="inline-flex items-center gap-1 rounded-full border border-current/15 bg-white/70 p-1"
      aria-label={text.language}
    >
      {(["id", "en"] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setLanguage(option)}
          aria-pressed={language === option}
          className={`min-h-9 min-w-10 rounded-full px-3 text-xs font-semibold transition-[background-color,color,transform] duration-200 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sisiq-blue-700 active:scale-95 ${
            language === option
              ? "bg-sisiq-navy-950 text-white"
              : "text-sisiq-slate-600 hover:bg-sisiq-slate-100"
          }`}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
