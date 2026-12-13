import Image from "next/image";

type BrandLogoProps = {
  variant?: "on-light" | "on-dark" | "symbol";
  decorative?: boolean;
};

export default function BrandLogo({
  variant = "on-light",
  decorative = false,
}: BrandLogoProps) {
  return (
    <Image
      className={variant === "symbol" ? "brand-symbol" : "brand-logo"}
      src={`/brand/safora-${variant}.webp`}
      alt={decorative ? "" : "SAFORA"}
      width={variant === "symbol" ? 295 : 1120}
      height={306}
      loading="eager"
      unoptimized
    />
  );
}
