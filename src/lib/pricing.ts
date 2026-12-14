import { delivery, freeDeliveryZone, packaging, type DeliveryId, type PackagingId } from "./config";

/** True when a postal code is inside the free-delivery zone (the City of Toronto by default). */
export function isInFreeDeliveryZone(postalCode: string | null | undefined): boolean {
  const pc = (postalCode ?? "").replace(/\s+/g, "").toUpperCase();
  return pc.length > 0 && freeDeliveryZone.postalPrefixes.some((p) => pc.startsWith(p.toUpperCase()));
}

/** The delivery fee for a method and destination: free inside the free-delivery zone. */
export function deliveryFeeCents(deliveryId: DeliveryId, postalCode?: string | null): number {
  const method = delivery[deliveryId];
  if (method.needsAddress && isInFreeDeliveryZone(postalCode)) return 0;
  return method.priceCents;
}

/**
 * The core JOYEÛ rule (same as bodo): a gift can hold several experiences,
 * and the giver pays only for the most expensive one. That price becomes the
 * certificate's value.
 */
export function certificateValueCents(items: { priceCents: number }[]): number {
  return items.reduce((max, i) => Math.max(max, i.priceCents), 0);
}

export type OrderTotals = {
  certificateValueCents: number;
  packagingFeeCents: number;
  deliveryFeeCents: number;
  totalCents: number;
};

export function giftOrderTotals(
  items: { priceCents: number }[],
  pack: PackagingId,
  deliveryId: DeliveryId,
  postalCode?: string | null,
): OrderTotals {
  const value = certificateValueCents(items);
  const packagingFee = packaging[pack].priceCents;
  const deliveryFee = deliveryFeeCents(deliveryId, postalCode);
  return {
    certificateValueCents: value,
    packagingFeeCents: packagingFee,
    deliveryFeeCents: deliveryFee,
    totalCents: value + packagingFee + deliveryFee,
  };
}

/**
 * How a recipient's choice is paid for:
 * - covered by the balance → the rest stays on the code for another experience
 * - more expensive → the balance is used up and they pay the difference ("top-up")
 */
export function splitRedemption(priceCents: number, balanceCents: number) {
  const fromBalanceCents = Math.min(priceCents, Math.max(0, balanceCents));
  const topUpCents = priceCents - fromBalanceCents;
  return { fromBalanceCents, topUpCents, remainingBalanceCents: balanceCents - fromBalanceCents };
}

/** Delivery methods allowed for a packaging choice. */
export function deliveryOptionsFor(pack: PackagingId): DeliveryId[] {
  return (Object.keys(delivery) as DeliveryId[]).filter((d) => delivery[d].packaging === pack);
}
