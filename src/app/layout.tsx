import type { Metadata, Viewport } from "next";
import "@fontsource/tenor-sans/index.css";
import "@fontsource-variable/figtree/index.css";
import "@fontsource-variable/figtree/wght-italic.css";
import "./globals.css";
import { site } from "@/lib/config";
import { brandInfo, getAppearance, logoUrl } from "@/lib/appearance";
import { resolveTheme, themeCss } from "@/lib/theme";
import { BrandProvider } from "@/components/Logo";

// Every page reads live data (catalog, gifts, bookings), so render on request.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const appearance = await getAppearance();
  return {
    metadataBase: new URL(site.url),
    title: { default: `${site.name} — Experience gifts in Toronto`, template: `%s · ${site.name}` },
    description: site.description,
    openGraph: { title: `${site.name} — ${site.tagline}`, description: site.description, siteName: site.name, locale: "en_CA", type: "website" },
    icons: { icon: logoUrl("icon", appearance) ?? "/icon.svg" },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const appearance = await getAppearance();
  return { themeColor: resolveTheme(appearance.colors).moss, width: "device-width", initialScale: 1 };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const appearance = await getAppearance();
  // Theme colours chosen in Admin → Appearance (only the ones that differ from the design).
  const themeStyles = themeCss(appearance.colors);
  return (
    <html lang="en-CA" data-scroll-behavior="smooth">
      <body>
        {themeStyles && <style id="joyeu-theme" dangerouslySetInnerHTML={{ __html: themeStyles }} />}
        <BrandProvider brand={brandInfo(appearance)}>{children}</BrandProvider>
      </body>
    </html>
  );
}
