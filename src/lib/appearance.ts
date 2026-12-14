import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, type DB, type Tx } from "./db";
import { settings } from "./db/schema";
import { site } from "./config";
import { cleanColors, resolveTheme, type ThemeColors, type ThemeToken } from "./theme";

/**
 * Admin → Appearance: theme colours and the uploaded logos, stored in the `settings` table.
 * Read on every page, so it is cached in memory for a short while; other server instances pick
 * up a change within CACHE_MS.
 */

export const LOGO_SLOTS = ["main", "dark", "icon"] as const;
export type LogoSlot = (typeof LOGO_SLOTS)[number];
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"] as const;
export type LogoType = (typeof LOGO_TYPES)[number];
export const MAX_LOGO_BYTES = 1_000_000;

export type Appearance = {
  colors: ThemeColors;
  logos: Partial<Record<LogoSlot, { v: string; type: LogoType }>>;
  /** Show the brand name as text next to an uploaded logo. */
  showName: boolean;
  /** Logo height in the header, in pixels. */
  logoHeight: number;
  /** With no logo for dark backgrounds, show the main logo in white there. */
  whiteOnDark: boolean;
};

export const DEFAULT_APPEARANCE: Appearance = { colors: {}, logos: {}, showName: false, logoHeight: 36, whiteOnDark: true };
export const LOGO_HEIGHT = { min: 24, max: 72 };

/** What the browser needs to draw the logo (see BrandProvider). */
export type BrandInfo = {
  name: string;
  logos: Partial<Record<LogoSlot, string>>;
  showName: boolean;
  logoHeight: number;
  whiteOnDark: boolean;
};

const KEY = "appearance";
const CACHE_MS = 30_000;
const cache = globalThis as unknown as { __joyeuAppearance?: { value: Appearance; at: number } };

function parseAppearance(raw: unknown): Appearance {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const logos: Appearance["logos"] = {};
  const rawLogos = (r.logos && typeof r.logos === "object" ? r.logos : {}) as Record<string, { v?: unknown; type?: unknown }>;
  for (const slot of LOGO_SLOTS) {
    const l = rawLogos[slot];
    if (l && typeof l.v === "string" && LOGO_TYPES.includes(l.type as LogoType)) logos[slot] = { v: l.v, type: l.type as LogoType };
  }
  const height = Number(r.logoHeight);
  return {
    colors: cleanColors(r.colors),
    logos,
    showName: r.showName === true,
    logoHeight: Number.isFinite(height) ? Math.min(LOGO_HEIGHT.max, Math.max(LOGO_HEIGHT.min, Math.round(height))) : DEFAULT_APPEARANCE.logoHeight,
    whiteOnDark: r.whiteOnDark !== false,
  };
}

async function readRow(exec: DB | Tx, key: string) {
  const [row] = await exec.select({ value: settings.value }).from(settings).where(eq(settings.key, key)).limit(1);
  return row?.value;
}

async function writeRow(exec: DB | Tx, key: string, value: unknown) {
  await exec
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
}

/**
 * The current appearance. Pass `exec` when called inside a database transaction (the read then
 * runs in a savepoint, so it can never disturb the caller's transaction).
 */
export async function getAppearance(opts: { exec?: DB | Tx; fresh?: boolean } = {}): Promise<Appearance> {
  const hit = cache.__joyeuAppearance;
  if (!opts.fresh && hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  try {
    const raw = opts.exec ? await opts.exec.transaction((sp) => readRow(sp as unknown as Tx, KEY)) : await readRow(await getDb(), KEY);
    const value = parseAppearance(raw);
    cache.__joyeuAppearance = { value, at: Date.now() };
    return value;
  } catch (err) {
    console.error("[joyeu] could not read the appearance settings", err);
    return hit?.value ?? DEFAULT_APPEARANCE;
  }
}

export async function saveAppearance(patch: Partial<Omit<Appearance, "logos">>): Promise<Appearance> {
  const db = await getDb();
  const next = await db.transaction(async (tx) => {
    const current = parseAppearance(await readRow(tx, KEY));
    const merged = parseAppearance({ ...current, ...patch, logos: current.logos });
    await writeRow(tx, KEY, merged);
    return merged;
  });
  cache.__joyeuAppearance = { value: next, at: Date.now() };
  return next;
}

/* ------------------------------------------------------------------- logos */

/** Recognises PNG, JPEG, WebP and SVG by their content (the file name or browser's claim isn't trusted). */
export function sniffLogoType(bytes: Uint8Array): LogoType | null {
  const b = bytes;
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  const head = new TextDecoder().decode(b.slice(0, 2048)).replace(/^﻿/, "").trimStart();
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?<svg[\s>]/i.test(head)) return "image/svg+xml";
  return null;
}

/** SVG files can carry scripts; logos never need them. */
export function svgLooksUnsafe(bytes: Uint8Array): boolean {
  const text = new TextDecoder().decode(bytes);
  return /<script|<foreignObject|javascript:|\son[a-z]+\s*=|<iframe|<embed|<object/i.test(text);
}

export async function getLogoFile(slot: LogoSlot): Promise<{ type: LogoType; bytes: Buffer; v: string } | null> {
  const raw = (await readRow(await getDb(), `logo:${slot}`)) as { type?: string; data?: string; v?: string } | undefined;
  if (!raw || typeof raw.data !== "string" || !LOGO_TYPES.includes(raw.type as LogoType)) return null;
  return { type: raw.type as LogoType, bytes: Buffer.from(raw.data, "base64"), v: String(raw.v ?? "") };
}

export async function saveLogoFile(slot: LogoSlot, type: LogoType, bytes: Buffer): Promise<void> {
  const v = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  const db = await getDb();
  const next = await db.transaction(async (tx) => {
    await writeRow(tx, `logo:${slot}`, { type, v, data: bytes.toString("base64") });
    const current = parseAppearance(await readRow(tx, KEY));
    const merged: Appearance = { ...current, logos: { ...current.logos, [slot]: { v, type } } };
    await writeRow(tx, KEY, merged);
    return merged;
  });
  cache.__joyeuAppearance = { value: next, at: Date.now() };
}

export async function removeLogoFile(slot: LogoSlot): Promise<void> {
  const db = await getDb();
  const next = await db.transaction(async (tx) => {
    await tx.delete(settings).where(eq(settings.key, `logo:${slot}`));
    const current = parseAppearance(await readRow(tx, KEY));
    const logos = { ...current.logos };
    delete logos[slot];
    const merged: Appearance = { ...current, logos };
    await writeRow(tx, KEY, merged);
    return merged;
  });
  cache.__joyeuAppearance = { value: next, at: Date.now() };
}

export function logoUrl(slot: LogoSlot, a: Appearance): string | undefined {
  const l = a.logos[slot];
  return l ? `/brand/${slot}?v=${l.v}` : undefined;
}

export function brandInfo(a: Appearance): BrandInfo {
  const logos: BrandInfo["logos"] = {};
  for (const slot of LOGO_SLOTS) {
    const url = logoUrl(slot, a);
    if (url) logos[slot] = url;
  }
  return { name: site.name, logos, showName: a.showName, logoHeight: a.logoHeight, whiteOnDark: a.whiteOnDark };
}

/* ------------------------------------------------------------------ emails */

/**
 * Email templates write {{c:<token>}} for colours and {{brand}} for the header; this fills them in
 * with the current theme and logo. (SVG logos aren't shown by most email apps, so those fall back
 * to the name.)
 */
export function brandEmailHtml(html: string, a: Appearance): string {
  const colors = resolveTheme(a.colors);
  const main = a.logos.main;
  const brand =
    main && main.type !== "image/svg+xml"
      ? `<img src="${site.url}/brand/main?v=${main.v}" alt="${site.name}" height="40" style="display:block;height:40px;width:auto;border:0;outline:none;">`
      : site.name;
  return html.replace(/\{\{c:([a-z-]+)\}\}/g, (m, token: string) => colors[token as ThemeToken] ?? m).replaceAll("{{brand}}", brand);
}
