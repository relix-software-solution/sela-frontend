import type { Billboard } from "@/types/billboard";
import {
  getBillboardTypeLabel,
  getDirectionLabel,
  getPricingUnitLabel,
  getPrintedSubtypeLabel,
} from "@/constants/billboard-options";

function toMoneyNumber(value: unknown) {
  const numberValue = Number(value ?? 0);

  return Number.isFinite(numberValue) ? numberValue : 0;
}

export function calculateBillboardPriceBreakdown(billboard: Billboard) {
  const basePrice = toMoneyNumber(billboard.price);

  const lightingPrice =
    billboard.hasLighting && billboard.lightingPrice
      ? toMoneyNumber(billboard.lightingPrice)
      : 0;

  const taxRatePercent = toMoneyNumber(billboard.taxRatePercent);

  // حسب منطقك: الضريبة على سعر اللوحة الأساسي فقط
  // 900 + 50 + 2% من 900 = 968
  const taxAmount = basePrice * (taxRatePercent / 100);

  const total = basePrice + lightingPrice + taxAmount;

  return {
    basePrice,
    lightingPrice,
    taxRatePercent,
    taxAmount,
    total,
  };
}

export function formatMoneyAmount(value: number, currency?: string | null) {
  const formatted = new Intl.NumberFormat("en", {
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);

  return `${formatted} ${currency || ""}`.trim();
}

export function formatBillboardType(billboard: Billboard) {
  const type = getBillboardTypeLabel(billboard.type);

  if (billboard.type === "PRINTED" && billboard.printedSubtype) {
    return `${type} · ${getPrintedSubtypeLabel(billboard.printedSubtype)}`;
  }

  return type;
}

export function formatBillboardDirection(billboard: Billboard) {
  if (!billboard.direction || billboard.direction === "UNKNOWN") {
    return "Not specified";
  }

  return getDirectionLabel(billboard.direction);
}

export function formatBillboardSize(billboard: Billboard) {
  if (!billboard.width || !billboard.height) return "Not specified";

  return `${billboard.width}m × ${billboard.height}m`;
}

// السعر الأساسي فقط
export function formatBillboardPrice(billboard: Billboard) {
  const { basePrice } = calculateBillboardPriceBreakdown(billboard);

  if (!basePrice) return "Contact";

  return formatMoneyAmount(basePrice, billboard.currency);
}

// الإجمالي: السعر الأساسي + الإضاءة + الضريبة
export function formatBillboardTotalPrice(billboard: Billboard) {
  const { total } = calculateBillboardPriceBreakdown(billboard);

  if (!total) return "Contact";

  return formatMoneyAmount(total, billboard.currency);
}

export function formatBillboardBasePrice(billboard: Billboard) {
  const { basePrice } = calculateBillboardPriceBreakdown(billboard);

  if (!basePrice) return "Contact";

  return formatMoneyAmount(basePrice, billboard.currency);
}

export function formatBillboardPricingUnit(billboard: Billboard) {
  return getPricingUnitLabel(billboard.pricingUnit || "MONTH");
}

export function formatBillboardLighting(billboard: Billboard) {
  if (!billboard.hasLighting) return "No lighting";

  const { lightingPrice } = calculateBillboardPriceBreakdown(billboard);

  if (lightingPrice > 0) {
    return `Lighting · ${formatMoneyAmount(lightingPrice, billboard.currency)}`;
  }

  return "Lighting included";
}

export function formatBillboardLightingPrice(billboard: Billboard) {
  if (!billboard.hasLighting) return "No lighting";

  const { lightingPrice } = calculateBillboardPriceBreakdown(billboard);

  if (!lightingPrice) return "Lighting included";

  return formatMoneyAmount(lightingPrice, billboard.currency);
}

export function formatBillboardTax(billboard: Billboard) {
  const { taxRatePercent } = calculateBillboardPriceBreakdown(billboard);

  if (!taxRatePercent) return "No tax";

  return `${taxRatePercent}%`;
}

export function formatBillboardTaxAmount(billboard: Billboard) {
  const { taxRatePercent, taxAmount } =
    calculateBillboardPriceBreakdown(billboard);

  if (!taxRatePercent) return "No tax";

  return `${taxRatePercent}% · ${formatMoneyAmount(
    taxAmount,
    billboard.currency,
  )}`;
}
