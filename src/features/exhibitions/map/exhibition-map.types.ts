import type {
  CreateExhibitionBoothPayload,
  ExhibitionBooth,
  ExhibitionBoothSetupOption,
  ExhibitionBoothShape,
  ExhibitionBoothStatus,
  ExhibitionCoordinate,
  UpdateExhibitionBoothBulkItemPayload,
} from "@/types/exhibition";

export type CanvasBooth = {
  id: string;
  serverId?: string;

  isNew?: boolean;
  isDirty?: boolean;
  isDeleted?: boolean;

  code: string;
  title: string;
  description: string;

  localPrice: string;
  internationalPrice: string;

  /**
   * Legacy fallback only. New setup pricing belongs to setupOptions.
   */
  setupPrice: string;
  setupOptions: ExhibitionBoothSetupOption[];

  currency: string;
  status: ExhibitionBoothStatus;

  color: string;
  area: string;
  sectorId: string | null;

  shape: ExhibitionBoothShape;

  /**
   * Coordinates are stored as percentage values from 0 to 100.
   */
  coordinates: ExhibitionCoordinate[];

  /**
   * Pixel values used by the canvas UI for rectangular booths.
   */
  x: number;
  y: number;
  width: number;
  height: number;

  /**
   * Rotation remains a frontend helper. Rotated rectangles must be converted
   * to polygon coordinates before being sent to the backend.
   */
  rotation: number;

  sortOrder: number;
};

export type ImageSize = {
  width: number;
  height: number;
};

export function boothToCanvasBooth(
  booth: ExhibitionBooth,
  imageSize: ImageSize,
): CanvasBooth {
  const normalizedShape = normalizeShape(booth.shape);
  const normalizedCoordinates = normalizeBoothCoordinates(
    booth.coordinates,
    normalizedShape,
  );

  const rect = coordinatesToRect(normalizedCoordinates, imageSize);

  return {
    id: booth.id,
    serverId: booth.id,

    isNew: false,
    isDirty: false,
    isDeleted: false,

    code: booth.code,
    title: booth.title || booth.code,
    description: booth.description || "",

    localPrice:
      booth.localPrice === null || booth.localPrice === undefined
        ? ""
        : String(booth.localPrice),
    internationalPrice:
      booth.internationalPrice === null ||
      booth.internationalPrice === undefined
        ? ""
        : String(booth.internationalPrice),
    setupPrice:
      booth.setupPrice === null || booth.setupPrice === undefined
        ? ""
        : String(booth.setupPrice),
    setupOptions: booth.setupOptions ?? [],

    currency: booth.currency || "USD",
    status: booth.status || "AVAILABLE",

    color: booth.effectiveColor || booth.color || "#F5A623",
    area: booth.area || "",
    sectorId: booth.sectorId ?? null,

    shape: normalizedShape,
    coordinates: normalizedCoordinates,

    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,

    rotation: 0,
    sortOrder: booth.sortOrder ?? 0,
  };
}

export function canvasBoothToCreatePayload(
  booth: CanvasBooth,
  imageSize: ImageSize,
  sortOrder: number,
): CreateExhibitionBoothPayload {
  return {
    sectorId: booth.sectorId || null,

    code: booth.code.trim(),
    title: booth.title.trim(),
    description: booth.description.trim() || undefined,

    localPrice: toNumberOrZero(booth.localPrice),
    internationalPrice: toNumberOrZero(booth.internationalPrice),
    ...(booth.setupPrice.trim()
      ? { setupPrice: toNumberOrZero(booth.setupPrice) }
      : {}),
    currency: booth.currency || "USD",
    status: booth.status || "AVAILABLE",

    shape: normalizeShape(booth.shape),
    coordinates: canvasBoothToCoordinates(booth, imageSize),

    color: booth.color || "#F5A623",
    area: booth.area.trim() || undefined,
    sortOrder,
  };
}

export function canvasBoothToUpdateBulkItem(
  booth: CanvasBooth,
  imageSize: ImageSize,
  sortOrder: number,
): UpdateExhibitionBoothBulkItemPayload {
  if (!booth.serverId) {
    throw new Error("Cannot create update payload without serverId");
  }

  return {
    id: booth.serverId,
    ...canvasBoothToCreatePayload(booth, imageSize, sortOrder),
  };
}

export function canvasBoothToCoordinates(
  booth: CanvasBooth,
  imageSize: ImageSize,
): ExhibitionCoordinate[] {
  const shape = normalizeShape(booth.shape);

  if (shape === "RECTANGLE") {
    return rectangleToTwoPoints(booth, imageSize);
  }

  const polygonCoordinates =
    booth.coordinates.length >= 3
      ? booth.coordinates
      : rectangleToPolygonPoints(booth, imageSize);

  return polygonCoordinates.map((point) => ({
    x: roundPercent(clamp(point.x, 0, 100)),
    y: roundPercent(clamp(point.y, 0, 100)),
  }));
}

export function createDefaultCanvasBooth({
  index,
  imageSize,
  shape = "RECTANGLE",
  sectorId = null,
}: {
  index: number;
  imageSize: ImageSize;
  shape?: ExhibitionBoothShape;
  sectorId?: string | null;
}): CanvasBooth {
  const safeWidth = imageSize.width || 1000;
  const safeHeight = imageSize.height || 700;

  const col = index % 5;
  const row = Math.floor(index / 5);

  const width = Math.max(80, safeWidth * 0.09);
  const height = Math.max(55, safeHeight * 0.075);

  const x = Math.min(40 + col * (width + 18), safeWidth - width - 20);
  const y = Math.min(40 + row * (height + 18), safeHeight - height - 20);

  const normalizedShape = normalizeShape(shape);
  const code = `A-${String(index + 1).padStart(2, "0")}`;

  const booth: CanvasBooth = {
    id: createLocalId(),
    serverId: undefined,

    isNew: true,
    isDirty: true,
    isDeleted: false,

    code,
    title: `Booth ${code}`,
    description: "",

    localPrice: "500",
    internationalPrice: "800",
    setupPrice: "",
    setupOptions: [],

    currency: "USD",
    status: "AVAILABLE",

    color: index % 2 === 0 ? "#F5A623" : "#38BDF8",
    area: "12 sqm",
    sectorId,

    shape: normalizedShape,

    x,
    y,
    width,
    height,

    coordinates: [],
    rotation: 0,
    sortOrder: index,
  };

  booth.coordinates =
    normalizedShape === "RECTANGLE"
      ? rectangleToTwoPoints(booth, imageSize)
      : rectangleToPolygonPoints(booth, imageSize);

  return booth;
}

export function updateCanvasBoothRectFromCoordinates(
  booth: CanvasBooth,
  imageSize: ImageSize,
): CanvasBooth {
  const rect = coordinatesToRect(booth.coordinates, imageSize);

  return {
    ...booth,
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,
  };
}

export function updateCanvasBoothCoordinatesFromRect(
  booth: CanvasBooth,
  imageSize: ImageSize,
): CanvasBooth {
  return {
    ...booth,
    coordinates: canvasBoothToCoordinates(booth, imageSize),
  };
}

export function normalizeShape(
  shape?: ExhibitionBoothShape | null,
): ExhibitionBoothShape {
  return shape === "POLYGON" ? "POLYGON" : "RECTANGLE";
}

export function isValidCanvasBooth(booth: CanvasBooth) {
  const shape = normalizeShape(booth.shape);

  if (!booth.code.trim()) {
    return {
      valid: false,
      message: "Booth code is required",
    };
  }

  if (!booth.title.trim()) {
    return {
      valid: false,
      message: "Booth title is required",
    };
  }

  if (!booth.sectorId) {
    return {
      valid: false,
      message: "Booth sector is required",
    };
  }

  if (!isValidNonNegativeNumber(booth.localPrice)) {
    return {
      valid: false,
      message: "Local price must be a valid number",
    };
  }

  if (!isValidNonNegativeNumber(booth.internationalPrice)) {
    return {
      valid: false,
      message: "International price must be a valid number",
    };
  }

  if (booth.setupPrice.trim() && !isValidNonNegativeNumber(booth.setupPrice)) {
    return {
      valid: false,
      message: "Legacy setup price must be a valid number",
    };
  }

  if (shape === "RECTANGLE") {
    const hasValidBox = booth.width > 0 && booth.height > 0;

    return {
      valid: hasValidBox,
      message: hasValidBox ? "" : "Rectangle booth must have valid size",
    };
  }

  const hasEnoughPoints = booth.coordinates.length >= 3;

  return {
    valid: hasEnoughPoints,
    message: hasEnoughPoints ? "" : "Polygon booth must have at least 3 points",
  };
}

function rectangleToTwoPoints(
  booth: CanvasBooth,
  imageSize: ImageSize,
): ExhibitionCoordinate[] {
  const width = imageSize.width || 1;
  const height = imageSize.height || 1;

  const x1 = (booth.x / width) * 100;
  const y1 = (booth.y / height) * 100;
  const x2 = ((booth.x + booth.width) / width) * 100;
  const y2 = ((booth.y + booth.height) / height) * 100;

  return [
    {
      x: roundPercent(clamp(x1, 0, 100)),
      y: roundPercent(clamp(y1, 0, 100)),
    },
    {
      x: roundPercent(clamp(x2, 0, 100)),
      y: roundPercent(clamp(y2, 0, 100)),
    },
  ];
}

function rectangleToPolygonPoints(
  booth: CanvasBooth,
  imageSize: ImageSize,
): ExhibitionCoordinate[] {
  const width = imageSize.width || 1;
  const height = imageSize.height || 1;

  const x1 = (booth.x / width) * 100;
  const y1 = (booth.y / height) * 100;
  const x2 = ((booth.x + booth.width) / width) * 100;
  const y2 = ((booth.y + booth.height) / height) * 100;

  return [
    {
      x: roundPercent(clamp(x1, 0, 100)),
      y: roundPercent(clamp(y1, 0, 100)),
    },
    {
      x: roundPercent(clamp(x2, 0, 100)),
      y: roundPercent(clamp(y1, 0, 100)),
    },
    {
      x: roundPercent(clamp(x2, 0, 100)),
      y: roundPercent(clamp(y2, 0, 100)),
    },
    {
      x: roundPercent(clamp(x1, 0, 100)),
      y: roundPercent(clamp(y2, 0, 100)),
    },
  ];
}

function normalizeBoothCoordinates(
  coordinates: ExhibitionCoordinate[] = [],
  shape: ExhibitionBoothShape,
): ExhibitionCoordinate[] {
  const cleaned = coordinates
    .filter(
      (point) =>
        Number.isFinite(point.x) &&
        Number.isFinite(point.y) &&
        point.x >= 0 &&
        point.x <= 100 &&
        point.y >= 0 &&
        point.y <= 100,
    )
    .map((point) => ({
      x: roundPercent(point.x),
      y: roundPercent(point.y),
    }));

  if (shape === "RECTANGLE") {
    if (cleaned.length >= 2) {
      return [cleaned[0], cleaned[1]];
    }

    return cleaned;
  }

  return cleaned;
}

function coordinatesToRect(
  coordinates: ExhibitionCoordinate[] = [],
  imageSize: ImageSize,
) {
  if (coordinates.length === 0) {
    return {
      x: imageSize.width / 2 - 50,
      y: imageSize.height / 2 - 30,
      width: 100,
      height: 60,
    };
  }

  const points = coordinates.map((point) => ({
    x: (point.x / 100) * imageSize.width,
    y: (point.y / 100) * imageSize.height,
  }));

  const minX = Math.min(...points.map((point) => point.x));
  const maxX = Math.max(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxY = Math.max(...points.map((point) => point.y));

  return {
    x: minX,
    y: minY,
    width: Math.max(24, maxX - minX),
    height: Math.max(24, maxY - minY),
  };
}

function toNumberOrZero(value: string) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed)) return 0;

  return parsed;
}

function isValidNonNegativeNumber(value: string) {
  const parsed = Number(value || 0);

  return Number.isFinite(parsed) && parsed >= 0;
}

function roundPercent(value: number) {
  return Math.round(value * 1000) / 1000;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function createLocalId() {
  return `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
