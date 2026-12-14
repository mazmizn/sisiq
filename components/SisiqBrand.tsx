import Image from "next/image";
import { BASE_PATH } from "@/lib/auth-urls";

export function SisiqBrand({
  inverse = false,
  compact = false,
  stacked = false,
}: {
  inverse?: boolean;
  compact?: boolean;
  stacked?: boolean;
}) {
  const size = compact ? "h-14 w-14" : stacked ? "h-32 w-32" : "h-24 w-24";
  const logo = inverse
    ? `${BASE_PATH}/branding/sisiq-logo-on-dark.png`
    : `${BASE_PATH}/branding/sisiq-logo-on-light.png`;

  return (
    <span className="inline-flex shrink-0 items-center justify-center">
      <Image
        src={logo}
        alt="SISIQ Advanced Materials"
        width={2048}
        height={2048}
        priority={stacked}
        className={`${size} object-contain`}
      />
    </span>
  );
}
