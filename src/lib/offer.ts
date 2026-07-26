import type { Billboard } from "@/types/billboard";
import type { Offer, OfferItem } from "@/types/offer";

export function getOfferItems(offer: Offer): OfferItem[] {
  if (Array.isArray(offer.items)) return offer.items;

  return [];
}

export function getOfferBillboardsCount(offer: Offer) {
  if (Array.isArray(offer.items)) {
    return offer.items.length;
  }

  if (typeof offer._count?.items === "number") {
    return offer._count.items;
  }

  return 0;
}

export function getBillboardLocalPrice(billboard?: Billboard | null) {
  if (!billboard) return 0;

  const value = Number(billboard.localPrice ?? billboard.price ?? 0);

  return Number.isFinite(value) ? value : 0;
}

export function getBillboardInternationalPrice(billboard?: Billboard | null) {
  if (!billboard) return 0;

  const value = Number(
    billboard.internationalPrice ??
      billboard.localPrice ??
      billboard.price ??
      0,
  );

  return Number.isFinite(value) ? value : 0;
}

export function getOfferLocalOriginalTotal(offer: Offer) {
  const directValue = Number(
    offer.localOriginalTotalPrice ?? offer.originalTotalPrice ?? 0,
  );

  if (Number.isFinite(directValue) && directValue > 0) {
    return directValue;
  }

  return getOfferItems(offer).reduce((total, item) => {
    const snapshot = Number(
      item.localPriceSnapshot ??
        item.priceSnapshot ??
        item.billboard?.localPrice,
    );

    if (Number.isFinite(snapshot)) return total + snapshot;

    return total + getBillboardLocalPrice(item.billboard);
  }, 0);
}

export function getOfferInternationalOriginalTotal(offer: Offer) {
  const directValue = Number(
    offer.internationalOriginalTotalPrice ?? offer.originalTotalPrice ?? 0,
  );

  if (Number.isFinite(directValue) && directValue > 0) {
    return directValue;
  }

  return getOfferItems(offer).reduce((total, item) => {
    const snapshot = Number(
      item.internationalPriceSnapshot ??
        item.priceSnapshot ??
        item.billboard?.internationalPrice,
    );

    if (Number.isFinite(snapshot)) return total + snapshot;

    return total + getBillboardInternationalPrice(item.billboard);
  }, 0);
}

/**
 * Fallback قديم للمكانات التي ما زالت تستخدم total واحد.
 */
export function getOfferOriginalTotal(offer: Offer) {
  return getOfferLocalOriginalTotal(offer);
}

export function getOfferLocalDiscountedTotal(offer: Offer) {
  const value = Number(
    offer.localDiscountedTotalPrice ?? offer.discountedTotalPrice ?? 0,
  );

  return Number.isFinite(value) ? value : 0;
}

export function getOfferInternationalDiscountedTotal(offer: Offer) {
  const value = Number(
    offer.internationalDiscountedTotalPrice ??
      offer.discountedTotalPrice ??
      offer.localDiscountedTotalPrice ??
      0,
  );

  return Number.isFinite(value) ? value : 0;
}

/**
 * Fallback قديم للمكانات التي ما زالت تستخدم total واحد.
 */
export function getOfferDiscountedTotal(offer: Offer) {
  return getOfferLocalDiscountedTotal(offer);
}

export function getOfferLocalDiscountAmount(offer: Offer) {
  if (
    offer.localDiscountAmount !== undefined &&
    offer.localDiscountAmount !== null
  ) {
    const value = Number(offer.localDiscountAmount);

    return Number.isFinite(value) ? value : 0;
  }

  if (offer.discountAmount !== undefined && offer.discountAmount !== null) {
    const value = Number(offer.discountAmount);

    return Number.isFinite(value) ? value : 0;
  }

  return Math.max(
    getOfferLocalOriginalTotal(offer) - getOfferLocalDiscountedTotal(offer),
    0,
  );
}

export function getOfferInternationalDiscountAmount(offer: Offer) {
  if (
    offer.internationalDiscountAmount !== undefined &&
    offer.internationalDiscountAmount !== null
  ) {
    const value = Number(offer.internationalDiscountAmount);

    return Number.isFinite(value) ? value : 0;
  }

  return Math.max(
    getOfferInternationalOriginalTotal(offer) -
      getOfferInternationalDiscountedTotal(offer),
    0,
  );
}

/**
 * Fallback قديم.
 */
export function getOfferDiscountAmount(offer: Offer) {
  return getOfferLocalDiscountAmount(offer);
}

export function getOfferLocalDiscountPercent(offer: Offer) {
  const original = getOfferLocalOriginalTotal(offer);
  const discount = getOfferLocalDiscountAmount(offer);

  if (original <= 0) return 0;

  return Math.round((discount / original) * 100);
}

export function getOfferInternationalDiscountPercent(offer: Offer) {
  const original = getOfferInternationalOriginalTotal(offer);
  const discount = getOfferInternationalDiscountAmount(offer);

  if (original <= 0) return 0;

  return Math.round((discount / original) * 100);
}

/**
 * Fallback قديم.
 */
export function getOfferDiscountPercent(offer: Offer) {
  return getOfferLocalDiscountPercent(offer);
}

export function formatMoney(
  value: number | string | undefined | null,
  currency = "USD",
) {
  const amount = Number(value ?? 0);

  if (!Number.isFinite(amount)) {
    return `0 ${currency}`;
  }

  return `${amount.toLocaleString()} ${currency}`;
}

export function formatOfferDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}
