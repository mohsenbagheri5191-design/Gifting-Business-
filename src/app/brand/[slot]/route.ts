import { getLogoFile, LOGO_SLOTS, type LogoSlot } from "@/lib/appearance";

/**
 * Serves the logos uploaded in Admin → Appearance: /brand/main, /brand/dark, /brand/icon.
 * Pages link to them with ?v=<content hash>, so a versioned URL can be cached for good.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slot: string }> }) {
  const { slot } = await params;
  if (!LOGO_SLOTS.includes(slot as LogoSlot)) return new Response("Not found", { status: 404 });
  const file = await getLogoFile(slot as LogoSlot);
  if (!file) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

  const versioned = new URL(req.url).searchParams.get("v") === file.v;
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.type,
      "Content-Length": String(file.bytes.length),
      "Cache-Control": versioned ? "public, max-age=31536000, immutable" : "public, max-age=60",
      "X-Content-Type-Options": "nosniff",
      // An SVG opened on its own must not be able to run anything.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
    },
  });
}
