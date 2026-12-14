export function SisiqWaves({
  variant,
  className = "",
}: {
  variant: "hero" | "auth";
  className?: string;
}) {
  if (variant === "auth") {
    return (
      <svg
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[370px] w-full sm:h-[410px] ${className}`}
        viewBox="0 0 1440 430"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <linearGradient id="auth-wave-fade" x1="720" y1="150" x2="720" y2="430" gradientUnits="userSpaceOnUse">
            <stop stopColor="#DDF5FF" stopOpacity=".2" />
            <stop offset=".48" stopColor="#EAF7FC" stopOpacity=".92" />
            <stop offset="1" stopColor="#FFF" />
          </linearGradient>
          <linearGradient id="auth-wave-highlight" x1="0" y1="245" x2="1440" y2="245" gradientUnits="userSpaceOnUse">
            <stop stopColor="#B9F0FF" stopOpacity=".05" />
            <stop offset=".4" stopColor="#C7F5FF" stopOpacity=".68" />
            <stop offset=".72" stopColor="#FFF" stopOpacity=".42" />
            <stop offset="1" stopColor="#A6DFFF" stopOpacity=".18" />
          </linearGradient>
        </defs>
        <path d="M0 173c164 37 310 36 469 4 175-35 316-89 475-132 184-49 344-49 496-20v405H0V173Z" fill="url(#auth-wave-fade)" />
        <path d="M0 198c162 54 314 61 469 33 175-32 303-99 480-145 190-49 334-55 491-29" stroke="url(#auth-wave-highlight)" strokeWidth="17" />
        <path d="M0 218c166 56 319 64 476 39 176-29 303-91 477-135 183-46 337-51 487-25" stroke="#D8F8FF" strokeOpacity=".72" strokeWidth="4" />
        <path d="M0 240c171 54 328 63 490 43 171-21 300-79 464-119 181-44 333-45 486-19" stroke="#FFF" strokeOpacity=".78" strokeWidth="3" />
        <path d="M0 263c174 55 331 65 496 48 170-18 300-68 462-106 179-41 332-42 482-16" stroke="#A8DDF3" strokeOpacity=".82" strokeWidth="5" />
        <path d="M0 286c176 55 337 65 507 51 171-14 295-58 455-91 178-36 329-36 478-10" stroke="#FFF" strokeOpacity=".92" strokeWidth="3" />
        <path d="M0 310c185 49 344 60 510 51 172-10 299-48 455-77 176-33 328-29 475-3" stroke="#C9EDF8" strokeOpacity=".85" strokeWidth="7" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      viewBox="0 0 1440 620"
      preserveAspectRatio="none"
      fill="none"
    >
      <defs>
        <linearGradient id="hero-wave-low" x1="1260" y1="180" x2="410" y2="615" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D9F3FF" stopOpacity=".82" />
          <stop offset=".4" stopColor="#9CCBF0" stopOpacity=".42" />
          <stop offset="1" stopColor="#0E57B4" stopOpacity=".14" />
        </linearGradient>
        <linearGradient id="hero-wave-light" x1="140" y1="276" x2="1300" y2="350" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C8F6FF" stopOpacity=".08" />
          <stop offset=".48" stopColor="#ECFCFF" stopOpacity=".72" />
          <stop offset=".78" stopColor="#FFF" stopOpacity=".55" />
          <stop offset="1" stopColor="#A7E7FF" stopOpacity=".16" />
        </linearGradient>
      </defs>
      <path d="M0 370c204 37 380 36 581-7 218-47 386-138 588-182 111-24 204-27 271-18v457H0V370Z" fill="url(#hero-wave-low)" />
      <path d="M0 290c190 41 352 35 538-6 202-45 389-149 593-204 116-31 215-40 309-32" stroke="#31C9ED" strokeOpacity=".48" strokeWidth="7" />
      <path d="M0 315c195 49 357 44 546 4 207-44 385-142 589-197 117-32 216-41 305-34" stroke="url(#hero-wave-light)" strokeWidth="16" />
      <path d="M0 338c201 49 367 45 560 8 204-39 381-128 578-179 118-30 215-37 302-31" stroke="#EAFBFF" strokeOpacity=".74" strokeWidth="5" />
      <path d="M0 362c204 52 377 49 571 15 199-35 372-113 567-160 117-28 213-34 302-28" stroke="#C8F2FF" strokeOpacity=".72" strokeWidth="4" />
      <path d="M0 390c214 52 387 51 584 21 199-31 364-95 552-136 118-26 215-29 304-23" stroke="#F8FDFF" strokeOpacity=".7" strokeWidth="3" />
    </svg>
  );
}
