import Image from "next/image";
import { BASE_PATH } from "@/lib/auth-urls";

export function ProductShowcase({
  title,
  description,
  stage,
  imageAlt,
  variant = "hero",
}: {
  title: string;
  description: string;
  stage: string;
  imageAlt: string;
  variant?: "hero" | "material";
}) {
  const isHero = variant === "hero";

  return (
    <figure
      className={`product-showcase-float overflow-hidden rounded-2xl border border-sisiq-cyan-400/80 bg-sisiq-navy-950 shadow-[0_16px_38px_rgba(4,20,45,0.3)] ${
        isHero ? "p-2" : "p-2.5 sm:p-3"
      }`}
    >
      <div className={`relative overflow-hidden rounded-xl ${isHero ? "h-[178px] sm:h-[196px]" : "h-[230px] sm:h-[300px]"}`}>
        <Image
          src={`${BASE_PATH}/sisiq-product-placeholder.svg`}
          alt={imageAlt}
          fill
          priority={isHero}
          sizes={isHero ? "(max-width: 1024px) 90vw, 40vw" : "(max-width: 1024px) 90vw, 48vw"}
          className="object-cover"
        />
      </div>
      <figcaption className={`flex items-center justify-between gap-3 ${isHero ? "px-1 pb-1 pt-2" : "px-1 pb-1 pt-3"}`}>
        <span className="min-w-0">
          <span className={`block truncate font-semibold text-white ${isHero ? "text-[11px]" : "text-sm"}`}>
            {title}
          </span>
          <span className="mt-0.5 block truncate text-[9px] leading-4 text-sisiq-slate-300">
            {description}
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-sisiq-cyan-400 px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.12em] text-sisiq-navy-950">
          {stage}
        </span>
      </figcaption>
    </figure>
  );
}
