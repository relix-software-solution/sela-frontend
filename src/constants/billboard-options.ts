import type {
  BillboardDirection,
  BillboardType,
  PricingUnit,
  PrintedSubtype,
} from "@/types/billboard";

export const BILLBOARD_TYPE_OPTIONS: {
  label: string;
  value: BillboardType;
  description: string;
}[] = [
  {
    label: "Digital",
    value: "DIGITAL",
    description: "LED screens and digital panels",
  },
  {
    label: "Printed",
    value: "PRINTED",
    description: "Printed outdoor billboard",
  },
  {
    label: "Ad Car",
    value: "AD_CAR",
    description: "Vehicle advertising",
  },
  {
    label: "3D Ad",
    value: "D_THREE",
    description: "Three-dimensional advertising",
  },
];

export const PRINTED_SUBTYPE_OPTIONS: {
  label: string;
  value: PrintedSubtype;
  description: string;
}[] = [
  {
    label: "Flex",
    value: "FLEX",
    description: "Flexible printed material",
  },
  {
    label: "Standard",
    value: "STANDARD",
    description: "Standard printed billboard",
  },
];

export const DIRECTION_OPTIONS: {
  label: string;
  value: BillboardDirection;
  description: string;
}[] = [
  {
    label: "Unknown",
    value: "UNKNOWN",
    description: "Direction is not specified",
  },
  {
    label: "Going",
    value: "GOING",
    description: "One direction",
  },
  {
    label: "Return",
    value: "RETURNING",
    description: "Opposite direction",
  },
  {
    label: "Both directions",
    value: "BOTH",
    description: "Visible from both directions",
  },
];

export const PRICING_UNIT_OPTIONS: {
  label: string;
  value: PricingUnit;
  description: string;
}[] = [
  {
    label: "Hour",
    value: "HOUR",
    description: "Only for ad cars",
  },
  {
    label: "Day",
    value: "DAY",
    description: "Daily pricing",
  },
  {
    label: "Week",
    value: "WEEK",
    description: "Weekly pricing",
  },
  {
    label: "Month",
    value: "MONTH",
    description: "Monthly pricing",
  },
  {
    label: "Year",
    value: "YEAR",
    description: "Yearly pricing",
  },
  {
    label: "Custom",
    value: "CUSTOM",
    description: "Custom pricing agreement",
  },
];

export function getPricingUnitOptionsForType(type?: BillboardType) {
  if (type === "AD_CAR") {
    return PRICING_UNIT_OPTIONS;
  }

  return PRICING_UNIT_OPTIONS.filter((option) => option.value !== "HOUR");
}

export function getBillboardTypeLabel(type?: string | null) {
  if (!type) return "—";

  const option = BILLBOARD_TYPE_OPTIONS.find((item) => item.value === type);

  return option?.label || type;
}

export function getPrintedSubtypeLabel(value?: string | null) {
  if (!value) return "—";

  const option = PRINTED_SUBTYPE_OPTIONS.find((item) => item.value === value);

  return option?.label || value;
}

export function getDirectionLabel(value?: string | null) {
  if (!value) return "—";

  const option = DIRECTION_OPTIONS.find((item) => item.value === value);

  return option?.label || value;
}

export function getPricingUnitLabel(value?: string | null) {
  if (!value) return "—";

  const option = PRICING_UNIT_OPTIONS.find((item) => item.value === value);

  return option?.label || value;
}

export function isPrintedBillboard(type?: string | null) {
  return type === "PRINTED";
}

export function isAdCarBillboard(type?: string | null) {
  return type === "AD_CAR";
}
