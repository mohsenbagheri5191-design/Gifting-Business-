"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ImageUp, RotateCcw, Trash2, TriangleAlert } from "lucide-react";
import { BrandProvider, Logo } from "@/components/Logo";
import type { BrandInfo, LogoSlot } from "@/lib/appearance";
import {
  BASE_TOKENS,
  DERIVED_TOKENS,
  THEME_DEFAULTS,
  THEME_PRESETS,
  contrastChecks,
  normalizeHex,
  resolveTheme,
  themeStyleVars,
  type ThemeColors,
  type ThemeToken,
} from "@/lib/theme";
import { cn } from "@/lib/ui";
import { removeLogo, saveAppearanceSettings, uploadLogo, type AppearanceInput } from "../../actions";

type Settings = Omit<AppearanceInput, "colors"> & { colors: ThemeColors };

const SLOTS: { slot: LogoSlot; title: string; text: string; dark?: boolean }[] = [
  { slot: "main", title: "Logo", text: "Header, gift certificates and emails. A PNG or SVG with a transparent background works best." },
  { slot: "dark", title: "Logo for dark backgrounds (optional)", text: "Footer and this admin menu. Without one, your logo is shown in white there.", dark: true },
  { slot: "icon", title: "Browser tab icon (optional)", text: "A small square image, such as your initial or monogram." },
];

export function AppearanceEditor({ saved, brand, heightRange }: { saved: Settings; brand: BrandInfo; heightRange: { min: number; max: number } }) {
  const router = useRouter();
  const [baseline, setBaseline] = useState<Settings>(saved);
  const [s, setS] = useState<Settings>(saved);
  const [saving, startSaving] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const resolved = useMemo(() => resolveTheme(s.colors), [s.colors]);
  const checks = useMemo(() => contrastChecks(s.colors), [s.colors]);
  const dirty = JSON.stringify(s) !== JSON.stringify(baseline);
  const previewBrand: BrandInfo = { ...brand, showName: s.showName, logoHeight: s.logoHeight, whiteOnDark: s.whiteOnDark };

  const setColor = (token: ThemeToken, value: string | null) =>
    setS((cur) => {
      const colors = { ...cur.colors };
      if (value) colors[token] = value;
      else delete colors[token];
      return { ...cur, colors };
    });

  function save() {
    setMessage(null);
    startSaving(async () => {
      const res = await saveAppearanceSettings({ ...s, colors: s.colors as Record<string, string> });
      if ("error" in res) setMessage({ ok: false, text: res.error });
      else {
        setBaseline(s);
        setMessage({ ok: true, text: "Saved. Every page now uses these settings (other visitors within about 30 seconds)." });
        router.refresh();
      }
    });
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="min-w-0 space-y-8">
        {/* ---------------------------------------------------------- logo */}
        <section className="rounded-[1.5rem] border border-line bg-paper p-6 sm:p-8">
          <h2 className="text-2xl">Logo</h2>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {SLOTS.map((x) => (
              <LogoSlotCard key={x.slot} {...x} url={brand.logos[x.slot]} onChanged={() => router.refresh()} />
            ))}
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <label className="flex items-start gap-3">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--color-moss)]" checked={s.showName} onChange={(e) => setS({ ...s, showName: e.target.checked })} />
              <span>
                <span className="font-semibold">Show the name “{brand.name}” next to my logo</span>
                <span className="block text-sm text-muted">Leave off if your logo already includes the name.</span>
              </span>
            </label>
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[var(--color-moss)]"
                checked={s.whiteOnDark}
                disabled={!!brand.logos.dark}
                onChange={(e) => setS({ ...s, whiteOnDark: e.target.checked })}
              />
              <span>
                <span className="font-semibold">Show my logo in white on dark backgrounds</span>
                <span className="block text-sm text-muted">{brand.logos.dark ? "Not needed: you uploaded a logo for dark backgrounds." : "Best for single-colour logos with a transparent background."}</span>
              </span>
            </label>
            <label className="sm:col-span-2">
              <span className="label">
                Logo size in the header: {s.logoHeight}px {brand.logos.main ? "" : "(applies to an uploaded logo)"}
              </span>
              <input
                type="range"
                min={heightRange.min}
                max={heightRange.max}
                value={s.logoHeight}
                onChange={(e) => setS({ ...s, logoHeight: Number(e.target.value) })}
                className="w-full max-w-md accent-[var(--color-moss)]"
              />
            </label>
          </div>
        </section>

        {/* -------------------------------------------------------- colours */}
        <section className="rounded-[1.5rem] border border-line bg-paper p-6 sm:p-8">
          <h2 className="text-2xl">Colours</h2>
          <p className="mt-1 text-sm text-ink-soft">Start from a palette or pick your own. Lighter and darker shades follow automatically.</p>

          <div className="mt-5 flex flex-wrap gap-2">
            {THEME_PRESETS.map((p) => {
              const c = resolveTheme(p.colors);
              const active = JSON.stringify(p.colors) === JSON.stringify(s.colors);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setS({ ...s, colors: { ...p.colors } })}
                  className={cn("flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition", active ? "border-moss ring-1 ring-moss" : "border-line hover:border-sage")}
                >
                  <span className="flex">
                    {[c.linen, c.moss, c.clay, c.forest].map((hex, i) => (
                      <span key={i} className="-ml-1 h-5 w-5 rounded-full border border-black/10 first:ml-0" style={{ background: hex }} />
                    ))}
                  </span>
                  {p.name}
                </button>
              );
            })}
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            {BASE_TOKENS.map(({ token, label, hint }) => (
              <ColorField
                key={token}
                label={label}
                hint={hint}
                value={resolved[token]}
                changed={!!s.colors[token] && s.colors[token] !== THEME_DEFAULTS[token]}
                onChange={(v) => setColor(token, v)}
                onReset={() => setColor(token, null)}
              />
            ))}
          </div>

          <details className="mt-7 rounded-2xl border border-line bg-linen/60 p-5">
            <summary className="font-semibold">Fine-tune every shade</summary>
            <p className="mt-2 text-sm text-muted">Each shade is worked out from your colours. Set one by hand to override it.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {DERIVED_TOKENS.map(({ token, label }) => {
                const manual = s.colors[token] !== undefined;
                return (
                  <div key={token} className="flex items-center gap-3 rounded-xl border border-line bg-paper px-3 py-2.5">
                    {manual ? (
                      <input type="color" aria-label={label} value={resolved[token]} onChange={(e) => setColor(token, e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-line bg-transparent" />
                    ) : (
                      <span className="h-8 w-10 rounded border border-line" style={{ background: resolved[token] }} />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{label}</span>
                      <span className="block font-mono text-xs text-muted">{resolved[token]}</span>
                    </span>
                    <button type="button" className="text-xs font-semibold text-moss hover:underline" onClick={() => setColor(token, manual ? null : resolved[token])}>
                      {manual ? "Automatic" : "Set by hand"}
                    </button>
                  </div>
                );
              })}
            </div>
          </details>

          <div className="mt-7">
            <p className="label">Readability</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {checks.map((c) => (
                <li key={c.label} className={cn("flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm", c.ok ? "bg-sage-mist/60" : "bg-clay-mist text-clay-deep")}>
                  <span className="flex items-center gap-2">
                    {c.ok ? <Check className="h-4 w-4 text-moss" /> : <TriangleAlert className="h-4 w-4" />}
                    {c.label}
                  </span>
                  <span className="font-mono text-xs">{c.ratio}:1</span>
                </li>
              ))}
            </ul>
            {checks.some((c) => !c.ok) && <p className="mt-2 text-sm text-clay-deep">Some text may be hard to read with these colours. Try a darker or lighter shade.</p>}
          </div>
        </section>

        {/* ---------------------------------------------------------- save */}
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-[1.5rem] border border-line bg-paper/95 p-4 shadow-[0_20px_40px_-30px_rgba(31,36,30,0.6)] backdrop-blur">
          <button type="button" className="btn btn-primary" onClick={save} disabled={saving || !dirty}>
            {saving ? "Saving…" : "Save changes"}
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setS(baseline)} disabled={saving || !dirty}>
            Discard
          </button>
          <button
            type="button"
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink"
            onClick={() => setS({ colors: {}, showName: false, logoHeight: 36, whiteOnDark: true })}
          >
            <RotateCcw className="h-4 w-4" /> Original design
          </button>
          {dirty && !saving && <span className="w-full text-sm text-clay-deep">You have unsaved changes.</span>}
          {message && <span className={cn("w-full text-sm", message.ok ? "text-moss" : "text-clay-deep")}>{message.text}</span>}
        </div>
      </div>

      {/* ------------------------------------------------------- preview */}
      <aside className="min-w-0">
        <div className="xl:sticky xl:top-6">
          <p className="label">Live preview</p>
          <BrandProvider brand={previewBrand}>
            <ThemePreview colors={s.colors} />
          </BrandProvider>
        </div>
      </aside>
    </div>
  );
}

function ColorField({ label, hint, value, changed, onChange, onReset }: { label: string; hint: string; value: string; changed: boolean; onChange: (v: string) => void; onReset: () => void }) {
  const [text, setText] = useState(value);
  const [focused, setFocused] = useState(false);
  const shown = focused ? text : value;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-linen/40 p-3">
      <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-14 shrink-0 cursor-pointer rounded-lg border border-line bg-transparent" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{label}</p>
        <p className="text-xs leading-snug text-muted">{hint}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <input
          aria-label={`${label} (hex code)`}
          className="w-24 rounded-lg border border-line bg-paper px-2 py-1 font-mono text-sm"
          value={shown}
          onFocus={() => {
            setText(value);
            setFocused(true);
          }}
          onChange={(e) => {
            setText(e.target.value);
            const hex = normalizeHex(e.target.value);
            if (hex) onChange(hex);
          }}
          onBlur={() => setFocused(false)}
          spellCheck={false}
        />
        {changed && (
          <button type="button" className="text-xs font-semibold text-moss hover:underline" onClick={onReset}>
            Reset
          </button>
        )}
      </div>
    </div>
  );
}

function LogoSlotCard({ slot, title, text, dark, url, onChanged }: { slot: LogoSlot; title: string; text: string; dark?: boolean; url?: string; onChanged: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const prepared = await prepareImage(file, slot);
      const form = new FormData();
      form.set("slot", slot);
      form.set("file", prepared.blob, prepared.name);
      const res = await uploadLogo(form);
      if ("error" in res) setError(res.error);
      else onChanged();
    } catch (err) {
      setError(err instanceof Error && err.message === "too-big" ? "That SVG is over 1 MB." : "We couldn't read that image. Please try a PNG or SVG.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    const res = await removeLogo(slot);
    setBusy(false);
    if ("error" in res) setError(res.error);
    else onChanged();
  }

  return (
    <div className="flex flex-col rounded-2xl border border-line p-4">
      <div className={cn("grid h-28 place-items-center rounded-xl px-4", dark ? "bg-forest" : "bg-linen")}>
        {slot === "icon" ? (
          url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="Browser tab icon" className="h-12 w-12 rounded-md object-contain" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/icon.svg" alt="Built-in browser tab icon" className="h-12 w-12 object-contain" />
          )
        ) : url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={title} className="max-h-16 max-w-full object-contain" />
        ) : (
          <Logo light={dark} />
        )}
      </div>
      <p className="mt-3 font-semibold">{title}</p>
      <p className="mt-1 flex-1 text-sm text-muted">{text}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => input.current?.click()}>
          <ImageUp className="h-4 w-4" /> {busy ? "Working…" : url ? "Replace" : "Upload"}
        </button>
        {url && (
          <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-soft hover:text-clay-deep" disabled={busy} onClick={remove}>
            <Trash2 className="h-4 w-4" /> Remove
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/png,image/svg+xml,image/webp,image/jpeg"
          className="sr-only"
          aria-label={`Upload ${title}`}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
          }}
        />
      </div>
      {error && <p className="mt-2 text-sm text-clay-deep">{error}</p>}
    </div>
  );
}

/** Shrinks large photos/PNGs in the browser before upload, so logos stay small and fast. SVGs are sent as they are. */
async function prepareImage(file: File, slot: LogoSlot): Promise<{ blob: Blob; name: string }> {
  const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
  if (isSvg) {
    if (file.size > 1_000_000) throw new Error("too-big");
    return { blob: file, name: "logo.svg" };
  }
  const bitmap = await createImageBitmap(file);
  const [maxW, maxH] = slot === "icon" ? [256, 256] : [1200, 480];
  const scale = Math.min(1, maxW / bitmap.width, maxH / bitmap.height);
  if (scale === 1 && file.size <= 600_000 && /^image\/(png|webp|jpeg)$/.test(file.type)) return { blob: file, name: file.name };
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const toBlob = (type: string, quality?: number) => new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("encode"))), type, quality));
  let blob = await toBlob("image/png");
  if (blob.size > 900_000) blob = await toBlob("image/webp", 0.9);
  return { blob, name: blob.type === "image/webp" ? "logo.webp" : "logo.png" };
}

/** A small page drawn with the chosen colours (they apply to everything inside it). */
function ThemePreview({ colors }: { colors: ThemeColors }) {
  const vars = themeStyleVars(colors) as React.CSSProperties;
  return (
    <div style={vars} className="overflow-hidden rounded-[1.5rem] border border-line bg-linen text-ink shadow-[0_30px_60px_-40px_rgba(31,36,30,0.6)]" aria-label="Preview of the website with these colours">
      <div className="bg-moss px-4 py-1.5 text-center text-[0.72rem] text-on-moss">
        Up to 5 experiences in one gift — <span className="font-semibold">you pay for just one</span>
      </div>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-linen px-4 py-3">
        <Logo />
        <span className="btn btn-outline btn-sm pointer-events-none !min-h-9 !px-3 !text-xs">Redeem a gift</span>
      </div>
      <div className="px-5 py-6">
        <p className="eyebrow">Experience gifts · Toronto</p>
        <p className="mt-2 font-display text-[1.9rem] leading-tight">
          Give a moment they&apos;ll <span className="text-clay">keep</span>.
        </p>
        <p className="mt-2 text-sm text-ink-soft">Put up to 5 experiences in one gift. You pay for the most expensive; they choose.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="btn btn-primary btn-sm pointer-events-none">Find a gift</span>
          <span className="btn btn-outline btn-sm pointer-events-none">I received a gift</span>
        </div>
        <div className="mt-5 rounded-[1.25rem] border border-line bg-paper p-4">
          <div className="flex items-center justify-between">
            <span className="chip">Toronto</span>
            <span className="rounded-full bg-clay px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-on-clay">New</span>
          </div>
          <p className="mt-3 font-display text-lg">Lakeside dinner with a view</p>
          <p className="text-xs text-gold">
            ★★★★★ <span className="text-muted">5.0 · 2 reviews</span>
          </p>
          <div className="mt-3 flex items-center justify-between">
            <span className="font-display text-xl">$240</span>
            <span className="rounded-full bg-sage-mist px-2.5 py-1 text-xs font-semibold text-moss">For two</span>
          </div>
          <div className="mt-3 rounded-xl bg-clay-mist px-3 py-2 text-xs text-clay-deep">Free delivery in Toronto</div>
          <input className="input mt-3 !min-h-10 py-2 text-sm" placeholder="Your email" readOnly tabIndex={-1} />
        </div>
      </div>
      <div className="bg-forest px-5 py-5 text-on-forest">
        <Logo light />
        <p className="mt-2 text-sm text-on-forest/75">Experience gifts for the people you love.</p>
        <span className="btn btn-light btn-sm pointer-events-none mt-3">Corporate gifting</span>
      </div>
    </div>
  );
}
