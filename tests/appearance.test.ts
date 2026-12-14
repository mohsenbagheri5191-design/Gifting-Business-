import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { closeDb } from "../src/lib/db";
import {
  brandEmailHtml,
  getAppearance,
  getLogoFile,
  removeLogoFile,
  saveAppearance,
  saveLogoFile,
  sniffLogoType,
  svgLooksUnsafe,
} from "../src/lib/appearance";
import { ALL_TOKENS, THEME_DEFAULTS, cleanColors, contrastRatio, normalizeHex, resolveTheme, themeCss } from "../src/lib/theme";
import { certificateEmail } from "../src/lib/email/templates";

afterAll(async () => {
  await closeDb();
});

describe("theme", () => {
  it("defaults match the stylesheet", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    for (const t of ALL_TOKENS) {
      const m = css.match(new RegExp(`--color-${t}:\\s*(#[0-9a-fA-F]{6});`));
      expect(m?.[1]?.toLowerCase(), t).toBe(THEME_DEFAULTS[t]);
    }
  });

  it("only ever outputs #rrggbb colours", () => {
    expect(normalizeHex("#ABC")).toBe("#aabbcc");
    expect(normalizeHex("3f4a36")).toBe("#3f4a36");
    expect(normalizeHex("red")).toBeNull();
    expect(normalizeHex("#000;}body{display:none")).toBeNull();
    const cleaned = cleanColors({ moss: "#123456", clay: "url(javascript:alert(1))", nope: "#ffffff" });
    expect(cleaned).toEqual({ moss: "#123456" });
    expect(themeCss({ moss: "</style><script>" } as never)).toBe("");
  });

  it("changes nothing when nothing was chosen", () => {
    expect(themeCss({})).toBe("");
    expect(resolveTheme({})).toEqual(THEME_DEFAULTS);
  });

  it("derives shades and keeps text readable", () => {
    const light = resolveTheme({ moss: "#f2d7e0" });
    expect(light["moss-deep"]).not.toBe(THEME_DEFAULTS["moss-deep"]);
    expect(contrastRatio(light["on-moss"], light.moss)).toBeGreaterThanOrEqual(4.5);

    const dark = resolveTheme({ linen: "#111315", ink: "#f2efe9", forest: "#000000" });
    expect(contrastRatio(dark.ink, dark.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(dark["on-forest"], dark.forest)).toBeGreaterThanOrEqual(4.5);
    expect(themeCss({ linen: "#111315" })).toContain("--color-linen:#111315;");
  });

  it("lets a hand-set shade win over the derived one", () => {
    expect(resolveTheme({ moss: "#224466", "moss-deep": "#010203" })["moss-deep"]).toBe("#010203");
  });
});

describe("appearance settings", () => {
  const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

  it("recognises logo files by their content", () => {
    expect(sniffLogoType(png)).toBe("image/png");
    expect(sniffLogoType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffLogoType(Buffer.from('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBe("image/svg+xml");
    expect(sniffLogoType(Buffer.from("<html><body>hi</body></html>"))).toBeNull();
    expect(svgLooksUnsafe(Buffer.from('<svg onload="alert(1)"></svg>'))).toBe(true);
    expect(svgLooksUnsafe(Buffer.from("<svg><script>alert(1)</script></svg>"))).toBe(true);
    expect(svgLooksUnsafe(Buffer.from('<svg viewBox="0 0 10 10"><path d="M0 0h10"/></svg>'))).toBe(false);
  });

  it("saves colours and logos", async () => {
    await saveAppearance({ colors: { moss: "#224466" }, showName: true, logoHeight: 500 });
    let a = await getAppearance({ fresh: true });
    expect(a.colors).toEqual({ moss: "#224466" });
    expect(a.showName).toBe(true);
    expect(a.logoHeight).toBe(72); // clamped

    await saveLogoFile("main", "image/png", png);
    a = await getAppearance({ fresh: true });
    expect(a.logos.main?.type).toBe("image/png");
    const file = await getLogoFile("main");
    expect(file?.bytes.equals(png)).toBe(true);
    expect(file?.v).toBe(a.logos.main?.v);

    await removeLogoFile("main");
    expect((await getAppearance({ fresh: true })).logos.main).toBeUndefined();
    expect(await getLogoFile("main")).toBeNull();
    expect((await getAppearance({ fresh: true })).colors).toEqual({ moss: "#224466" }); // colours untouched
  });

  it("fills the theme and brand into emails", async () => {
    const email = certificateEmail({
      code: "ABCDEFGHJKMNPQ",
      recipientName: "Yashar",
      fromName: "Dexter",
      message: "Enjoy",
      items: [{ title: "Comedy Night Out", optionLabel: "For two", duration: "2 hours" }],
      expiresAt: null,
      toBuyer: false,
    });
    expect(email.html).toContain("{{c:moss}}");
    const html = brandEmailHtml(email.html, await getAppearance({ fresh: true }));
    expect(html).not.toMatch(/\{\{/);
    expect(html).toContain("#224466");
    expect(email.subject).toBe("Dexter sent you a JOYEÛ gift");
  });
});
