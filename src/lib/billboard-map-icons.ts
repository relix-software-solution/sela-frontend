import L from "leaflet";
import type { Billboard } from "@/types/billboard";

export type NormalizedMapBillboard = Billboard & {
  latitude: number;
  longitude: number;
};

export function toMapNumber(value: unknown) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
}

export function normalizeMapBillboards(
  billboards: Billboard[],
  options?: {
    approvedOnly?: boolean;
  },
): NormalizedMapBillboard[] {
  return billboards
    .filter((billboard) => {
      if (!options?.approvedOnly) return true;
      return billboard.status === "APPROVED";
    })
    .map((billboard) => {
      const latitude = toMapNumber(billboard.latitude);
      const longitude = toMapNumber(billboard.longitude);

      if (latitude === null || longitude === null) return null;

      return {
        ...billboard,
        latitude,
        longitude,
      };
    })
    .filter(Boolean) as NormalizedMapBillboard[];
}

export function getBillboardTypeValue(billboard: Billboard) {
  return String(billboard.type ?? "")
    .trim()
    .toUpperCase()
    .replaceAll("-", "_")
    .replaceAll(" ", "_");
}

export function isDigitalBillboardType(type: string) {
  return (
    type === "DIGITAL" ||
    type.includes("DIGITAL") ||
    type.includes("LED") ||
    type.includes("SCREEN")
  );
}

export function isAdCarBillboardType(type: string) {
  return (
    type === "AD_CAR" ||
    type === "CAR" ||
    type.includes("AD_CAR") ||
    type.includes("ADCAR") ||
    type.includes("CAR") ||
    type.includes("VEHICLE")
  );
}

export function getBillboardOrientation(billboard: Billboard) {
  const width = toMapNumber(billboard.width);
  const height = toMapNumber(billboard.height);

  if (width !== null && height !== null && width > 0 && height > 0) {
    return height > width ? "portrait" : "landscape";
  }

  return "landscape";
}

function getCarMarkerSvg(isActive = false) {
  const body = isActive ? "#F5A623" : "#122B4E";
  const stroke = isActive ? "#FFFFFF" : "#122B4E";
  const box = isActive ? "#FFFFFF" : "#F8FAFC";
  const wheel = isActive ? "#F5A623" : "#071527";
  const wheelStroke = isActive ? "#FFFFFF" : "#122B4E";
  const cabin = isActive ? "#DDE7F5" : "#EAF1FB";

  return `
    <svg
      class="sela-ad-truck-svg"
      viewBox="0 0 84 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <!-- billboard box -->
      <rect x="8" y="10" width="34" height="20" rx="3.5" fill="${box}" stroke="${stroke}" stroke-width="3"/>
      <rect x="12" y="14" width="26" height="12" rx="1.8" fill="white" stroke="${stroke}" stroke-width="1.6"/>

      <!-- truck body -->
      <path
        d="M44 16
           H58
           C60 16 61.3 16.6 62.6 17.9
           L69.5 24.8
           C70.5 25.8 71 26.9 71 28.2
           V34.5
           C71 36.4 69.4 38 67.5 38
           H50
           C48.6 38 47.6 37.4 46.6 36.3
           L44 33.8
           Z"
        fill="${body}"
        stroke="${stroke}"
        stroke-width="2.8"
        stroke-linejoin="round"
      />

      <!-- cabin glass -->
      <path
        d="M58 20.5H62.8C63.6 20.5 64.1 20.7 64.7 21.3L68 24.6C68.8 25.4 68.2 26.8 67 26.8H58Z"
        fill="${cabin}"
      />

      <!-- base -->
      <path
        d="M8 30.2H45.5L48.4 33.2C49 33.8 49.6 34.1 50.4 34.1H69"
        stroke="${stroke}"
        stroke-width="2.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      />

      <!-- wheels -->
      <circle cx="20" cy="40" r="5.4" fill="${wheel}" stroke="${wheelStroke}" stroke-width="2.4"/>
      <circle cx="38" cy="40" r="5.4" fill="${wheel}" stroke="${wheelStroke}" stroke-width="2.4"/>
      <circle cx="58" cy="40" r="5.4" fill="${wheel}" stroke="${wheelStroke}" stroke-width="2.4"/>

      <!-- inner wheel dots -->
      <circle cx="20" cy="40" r="1.4" fill="${isActive ? "#FFFFFF" : "#F5A623"}"/>
      <circle cx="38" cy="40" r="1.4" fill="${isActive ? "#FFFFFF" : "#F5A623"}"/>
      <circle cx="58" cy="40" r="1.4" fill="${isActive ? "#FFFFFF" : "#F5A623"}"/>
    </svg>
  `;
}

export function getUnifiedBillboardMapIcon(
  billboard: NormalizedMapBillboard,
  options?: {
    active?: boolean;
  },
) {
  const type = getBillboardTypeValue(billboard);
  const orientation = getBillboardOrientation(billboard);

  const isDigital = isDigitalBillboardType(type);
  const isAdCar = isAdCarBillboardType(type);
  const isActive = Boolean(options?.active);

  if (isAdCar) {
    return L.divIcon({
      className: "",
      html: `
      <div
        class="sela-ad-truck-map-marker ${
          isActive ? "sela-ad-truck-map-marker--active" : ""
        }"
        title="${type}"
      >
        <span class="sela-ad-truck-map-marker__badge">
          ${getCarMarkerSvg(isActive)}
        </span>
      </div>
    `,
      iconSize: isActive ? [68, 58] : [60, 50],
      iconAnchor: isActive ? [34, 50] : [30, 43],
      popupAnchor: [0, isActive ? -42 : -36],
    });
  }

  const markerClass = [
    "sela-map-marker",
    orientation === "portrait"
      ? "sela-map-marker--portrait"
      : "sela-map-marker--landscape",
    isDigital ? "sela-map-marker--digital" : "sela-map-marker--printed",
    isActive ? "sela-map-marker--active" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return L.divIcon({
    className: "",
    html: `<div class="${markerClass}" title="${type}"></div>`,
    iconSize:
      orientation === "portrait"
        ? isActive
          ? [34, 52]
          : [28, 42]
        : isActive
          ? [44, 38]
          : [34, 30],
    iconAnchor:
      orientation === "portrait"
        ? isActive
          ? [17, 48]
          : [14, 38]
        : isActive
          ? [22, 34]
          : [17, 26],
    popupAnchor: [0, orientation === "portrait" ? -36 : -24],
  });
}

export const draftBillboardMapIcon = L.divIcon({
  className: "",
  html: `<div class="sela-map-marker-draft"></div>`,
  iconSize: [38, 38],
  iconAnchor: [19, 19],
  popupAnchor: [0, -16],
});
