"use client";

import { createContext, useContext } from "react";
import { site } from "@/lib/config";
import type { BrandInfo } from "@/lib/appearance";
import { cn } from "@/lib/ui";

const BrandContext = createContext<BrandInfo>({ name: site.name, logos: {}, showName: false, logoHeight: 36, whiteOnDark: true });

/** Makes the logo settings from Admin → Appearance available to every Logo on the page. */
export function BrandProvider({ brand, children }: { brand: BrandInfo; children: React.ReactNode }) {
  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>;
}

export const useBrand = () => useContext(BrandContext);

/** The JOYEÛ mark: an arched doorway with a sprout — a moment opening up and growing. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 40" className={cn("h-8 w-auto", className)} aria-hidden fill="none">
      <path d="M3.5 38.5V16a12.5 12.5 0 0 1 25 0v22.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 35V21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M16 26.5c-4.6 0-7.2-2.7-7.6-6.8 4.6 0 7.2 2.7 7.6 6.8Z" fill="currentColor" />
      <path d="M16 22.6c4.1-.2 6.5-2.7 6.8-6.4-4.1.2-6.5 2.7-6.8 6.4Z" fill="currentColor" opacity=".55" />
      <path d="M1 38.5h30" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** The name in widely spaced capitals of the display face (the negative margin cancels the last letter's tracking). */
function Wordmark({ small }: { small?: boolean }) {
  return <span className={cn("mr-[-0.26em] font-display uppercase leading-none tracking-[0.26em]", small ? "text-[1.05rem]" : "text-[1.32rem]")}>{site.name}</span>;
}

/**
 * The logo: the uploaded one from Admin → Appearance, or the built-in mark and name.
 * `light` is for dark backgrounds (footer, admin sidebar); `small` for the certificate.
 */
export function Logo({ className, light = false, small = false }: { className?: string; light?: boolean; small?: boolean }) {
  const brand = useBrand();
  const src = light ? (brand.logos.dark ?? brand.logos.main) : brand.logos.main;
  const color = light ? "text-on-forest" : "text-moss";

  if (src) {
    const whiten = light && !brand.logos.dark && brand.whiteOnDark;
    const height = Math.round(brand.logoHeight * (small ? 0.8 : 1));
    return (
      <span className={cn("inline-flex items-center gap-3", color, className)}>
        {/* A plain img: logos may be SVG and are already sized for the web when uploaded. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={brand.showName ? "" : brand.name}
          style={{ height }}
          className={cn("w-auto max-w-[min(15rem,55vw)] object-contain", whiten && "brightness-0 invert")}
        />
        {brand.showName && <Wordmark small={small} />}
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center", small ? "gap-2" : "gap-3", color, className)}>
      <LogoMark className={small ? "h-7" : "h-8"} />
      <Wordmark small={small} />
    </span>
  );
}
