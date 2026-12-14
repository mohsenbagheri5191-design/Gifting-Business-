/**
 * Theme colours, editable in Admin → Appearance.
 *
 * Every colour in the design is a CSS variable (--color-<token>, see globals.css). The admin picks
 * a handful of BASE colours; the lighter and darker shades are worked out from them, and text that
 * sits on a coloured surface (buttons, dark sections) automatically switches between light and dark
 * so it stays readable. Each shade can still be set by hand ("advanced").
 *
 * Only #rrggbb values ever leave this module, so the generated CSS cannot carry anything else.
 * Shared by the server (CSS for every page, email colours) and the admin editor (live preview).
 */

export type ThemeToken =
  | "linen"
  | "paper"
  | "field"
  | "sand"
  | "oat"
  | "line"
  | "ink"
  | "ink-soft"
  | "muted"
  | "moss"
  | "moss-deep"
  | "on-moss"
  | "sage"
  | "sage-mist"
  | "clay"
  | "clay-deep"
  | "clay-mist"
  | "on-clay"
  | "forest"
  | "on-forest"
  | "gold";

export type ThemeColors = Partial<Record<ThemeToken, string>>;

/** Must match the @theme block in src/app/globals.css (a test checks this). */
export const THEME_DEFAULTS: Record<ThemeToken, string> = {
  linen: "#f4efe6",
  paper: "#fbf8f2",
  field: "#fffdf9",
  sand: "#ede5d7",
  oat: "#e6dac6",
  line: "#e2d9c9",
  ink: "#1f241e",
  "ink-soft": "#4b4f46",
  muted: "#6c675c",
  moss: "#3f4a36",
  "moss-deep": "#2e3728",
  "on-moss": "#f4efe6",
  sage: "#8c9a7e",
  "sage-mist": "#e3e8da",
  clay: "#b8714b",
  "clay-deep": "#96593a",
  "clay-mist": "#f2e2d6",
  "on-clay": "#ffffff",
  forest: "#1e2620",
  "on-forest": "#f4efe6",
  gold: "#b8935a",
};

export type BaseToken = "linen" | "ink" | "moss" | "clay" | "sage" | "forest" | "gold";

/** The colours the admin chooses directly. */
export const BASE_TOKENS: { token: BaseToken; label: string; hint: string }[] = [
  { token: "linen", label: "Background", hint: "The page itself" },
  { token: "ink", label: "Text", hint: "Headings and body text" },
  { token: "moss", label: "Primary", hint: "Buttons, logo, selected items, top bar" },
  { token: "clay", label: "Accent", hint: "Small labels, badges, highlights" },
  { token: "sage", label: "Soft accent", hint: "Icons and tags" },
  { token: "forest", label: "Dark sections", hint: "Footer and feature panels" },
  { token: "gold", label: "Stars", hint: "Review ratings" },
];

type DerivedToken = Exclude<ThemeToken, BaseToken>;

/** Shades worked out from the base colours (the admin can still override each one). */
export const DERIVED_TOKENS: { token: DerivedToken; label: string; from: BaseToken[]; derive: (c: Record<ThemeToken, string>) => string }[] = [
  { token: "paper", label: "Cards & panels", from: ["linen"], derive: (c) => mix(c.linen, "#ffffff", isLight(c.linen) ? 0.45 : 0.07) },
  { token: "field", label: "Form fields", from: ["linen"], derive: (c) => mix(c.linen, "#ffffff", isLight(c.linen) ? 0.75 : 0.1) },
  { token: "sand", label: "Subtle fills", from: ["linen", "ink"], derive: (c) => mix(c.linen, c.ink, 0.05) },
  { token: "oat", label: "Deeper fills", from: ["linen", "ink"], derive: (c) => mix(c.linen, c.ink, 0.1) },
  { token: "line", label: "Borders", from: ["linen", "ink"], derive: (c) => mix(c.linen, c.ink, 0.09) },
  { token: "ink-soft", label: "Secondary text", from: ["ink", "linen"], derive: (c) => mix(c.ink, c.linen, 0.22) },
  { token: "muted", label: "Quiet text", from: ["ink", "linen"], derive: (c) => mix(c.ink, c.linen, 0.36) },
  { token: "moss-deep", label: "Primary (hover)", from: ["moss"], derive: (c) => mix(c.moss, "#000000", 0.22) },
  { token: "on-moss", label: "Text on primary", from: ["moss", "linen", "ink"], derive: (c) => readableOn(c.moss, c.linen, c.ink) },
  { token: "sage-mist", label: "Soft accent fill", from: ["sage", "linen"], derive: (c) => mix(c.sage, c.linen, 0.8) },
  { token: "clay-deep", label: "Accent text", from: ["clay", "linen"], derive: (c) => mix(c.clay, isLight(c.linen) ? "#000000" : "#ffffff", 0.2) },
  { token: "clay-mist", label: "Accent fill", from: ["clay", "linen"], derive: (c) => mix(c.clay, c.linen, 0.88) },
  { token: "on-clay", label: "Text on accent", from: ["clay", "linen", "ink"], derive: (c) => readableOn(c.clay, "#ffffff", c.ink) },
  { token: "on-forest", label: "Text on dark sections", from: ["forest", "linen", "ink"], derive: (c) => readableOn(c.forest, c.linen, c.ink) },
];

export const ALL_TOKENS = Object.keys(THEME_DEFAULTS) as ThemeToken[];

/** Ready-made palettes to start from. */
export const THEME_PRESETS: { id: string; name: string; colors: ThemeColors }[] = [
  { id: "original", name: "Original — moss & clay", colors: {} },
  { id: "midnight", name: "Midnight — navy & gold", colors: { linen: "#f5f3ef", ink: "#16192b", moss: "#1f2a4d", clay: "#b08a3e", sage: "#7f8bb0", forest: "#121833", gold: "#c39a45" } },
  { id: "blush", name: "Blush — rose & plum", colors: { linen: "#f8f0ee", ink: "#2b1d22", moss: "#7a3b52", clay: "#c4786a", sage: "#c9a2a8", forest: "#3a1f2b", gold: "#c9956b" } },
  { id: "coast", name: "Coast — sea blue & sand", colors: { linen: "#f2f2ec", ink: "#14262b", moss: "#1f5a68", clay: "#d08a4e", sage: "#8fb3b0", forest: "#0f2e36", gold: "#d1a046" } },
  { id: "noir", name: "Noir — black & white", colors: { linen: "#fafafa", ink: "#111111", moss: "#111111", clay: "#8a6d4b", sage: "#9a9a9a", forest: "#141414", gold: "#b48a4a" } },
];

/* ------------------------------------------------------------------ colour maths */

/** "#abc", "ABCDEF" or "#AbCdEf" → "#aabbcc"; anything else → null. */
export function normalizeHex(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let v = value.trim().toLowerCase();
  if (!v.startsWith("#")) v = `#${v}`;
  if (/^#[0-9a-f]{3}$/.test(v)) v = `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  return /^#[0-9a-f]{6}$/.test(v) ? v : null;
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: number[]): string {
  return `#${[r, g, b].map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, "0")).join("")}`;
}

/** Mixes `amount` (0–1) of colour b into colour a. */
export function mix(a: string, b: string, amount: number): string {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  return toHex([ar + (br - ar) * amount, ag + (bg - ag) * amount, ab + (bb - ab) * amount]);
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isLight(hex: string): boolean {
  return luminance(hex) > 0.4;
}

/** WCAG contrast ratio, 1 to 21. 4.5 or more is comfortable for normal text. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The theme's light or dark text colour — whichever reads better on `surface`. */
function readableOn(surface: string, light: string, dark: string): string {
  const lightText = isLight(light) ? light : "#ffffff";
  const darkText = isLight(dark) ? "#111111" : dark;
  return contrastRatio(surface, lightText) >= contrastRatio(surface, darkText) ? lightText : darkText;
}

/* ------------------------------------------------------------------ resolving */

/** Keeps only valid #rrggbb values for known tokens. */
export function cleanColors(input: unknown): ThemeColors {
  const out: ThemeColors = {};
  if (!input || typeof input !== "object") return out;
  for (const t of ALL_TOKENS) {
    const v = normalizeHex((input as Record<string, unknown>)[t]);
    if (v) out[t] = v;
  }
  return out;
}

/**
 * Every token's final colour. A shade the admin set by hand wins; otherwise it is worked out
 * again when one of its base colours changed; otherwise the designed default stays.
 */
export function resolveTheme(input: ThemeColors): Record<ThemeToken, string> {
  const colors = cleanColors(input);
  const changed = (t: ThemeToken) => colors[t] !== undefined && colors[t] !== THEME_DEFAULTS[t];
  const out = { ...THEME_DEFAULTS };
  for (const { token } of BASE_TOKENS) if (colors[token]) out[token] = colors[token]!;
  for (const d of DERIVED_TOKENS) {
    if (colors[d.token]) out[d.token] = colors[d.token]!;
    else if (d.from.some(changed)) out[d.token] = d.derive(out);
  }
  return out;
}

/** CSS for the tokens that differ from the design defaults ("" when nothing changed). */
export function themeCss(input: ThemeColors): string {
  const resolved = resolveTheme(input);
  const vars = ALL_TOKENS.filter((t) => resolved[t] !== THEME_DEFAULTS[t]).map((t) => `--color-${t}:${resolved[t]};`);
  return vars.length ? `:root{${vars.join("")}}` : "";
}

/** The same tokens as inline CSS variables (for a preview area). */
export function themeStyleVars(input: ThemeColors): Record<string, string> {
  const resolved = resolveTheme(input);
  return Object.fromEntries(ALL_TOKENS.map((t) => [`--color-${t}`, resolved[t]]));
}

/** Pairs that must stay readable, with their contrast ratio. */
export function contrastChecks(input: ThemeColors) {
  const c = resolveTheme(input);
  const pairs: [string, string, string, number][] = [
    ["Text on the background", c.ink, c.linen, 4.5],
    ["Text on cards", c.ink, c.paper, 4.5],
    ["Secondary text on the background", c["ink-soft"], c.linen, 4.5],
    ["Button text on the primary colour", c["on-moss"], c.moss, 4.5],
    ["Text in dark sections", c["on-forest"], c.forest, 4.5],
    ["Text on the accent colour", c["on-clay"], c.clay, 3],
    ["Accent labels on the background", c["clay-deep"], c.linen, 3],
  ];
  return pairs.map(([label, fg, bg, min]) => ({ label, ratio: Math.round(contrastRatio(fg, bg) * 10) / 10, ok: contrastRatio(fg, bg) >= min, min }));
}
