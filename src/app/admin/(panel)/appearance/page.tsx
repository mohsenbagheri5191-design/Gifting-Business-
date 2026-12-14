import { brandInfo, getAppearance, LOGO_HEIGHT } from "@/lib/appearance";
import { AdminTitle } from "../ui";
import { AppearanceEditor } from "./AppearanceEditor";

export const metadata = { title: "Appearance" };

export default async function AppearancePage() {
  const appearance = await getAppearance({ fresh: true });
  const brand = brandInfo(appearance);
  return (
    <>
      <AdminTitle title="Appearance" />
      <p className="-mt-4 mb-8 max-w-2xl text-ink-soft">
        Your logo and colours, used across the website, gift certificates and emails. Logos are saved as soon as you upload them; colour changes when
        you press Save.
      </p>
      <AppearanceEditor
        saved={{ colors: appearance.colors, showName: appearance.showName, logoHeight: appearance.logoHeight, whiteOnDark: appearance.whiteOnDark }}
        brand={brand}
        heightRange={LOGO_HEIGHT}
      />
    </>
  );
}
