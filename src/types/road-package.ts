import type {
  Billboard,
  BillboardDirection,
  BillboardStatus,
  BillboardType,
  PricingUnit,
  PrintedSubtype,
} from "@/types/billboard";

export type RoadPackageStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "ARCHIVED"
  | BillboardStatus
  | string;

export type RoadPackageBillboardPoint = {
  latitude: number;
  longitude: number;
  order: number;
};

export type RoadPackageBillboardDefaults = {
  country: string;
  province: string;
  city: string;

  type: BillboardType;
  printedSubtype?: PrintedSubtype | null;

  width?: number;
  height?: number;

  hasLighting: boolean;
  lightingPrice?: number | null;

  /**
   * Non-printed pricing
   */
  localPrice?: number;
  internationalPrice?: number;

  /**
   * Printed pricing
   */
  localFlexPrice?: number;
  internationalFlexPrice?: number;
  localStandardAddedValue?: number;
  internationalStandardAddedValue?: number;

  /**
   * Optional fallback فقط لو عندك داتا قديمة أو UI قديم
   */
  price?: number;

  pricingUnit: PricingUnit;
  currency: string;
  taxRatePercent?: number;
};

export type RoadPackage = {
  id: string;
  companyId?: string;

  title: string;
  description?: string | null;

  startLatitude: number | string;
  startLongitude: number | string;
  endLatitude: number | string;
  endLongitude: number | string;

  billboardsCount: number;
  distanceBetweenBoards?: number | string | null;

  direction?: BillboardDirection;
  status?: RoadPackageStatus;
  rejectionReason?: string | null;

  billboardPoints?: RoadPackageBillboardPoint[];
  billboardDefaults?: RoadPackageBillboardDefaults | null;

  billboards?: Billboard[];

  company?: {
    id: string;
    name: string;
    status?: string;
  } | null;

  createdAt?: string;
  updatedAt?: string;
};

export type CreateRoadPackagePayload = {
  title: string;
  description?: string;

  startLatitude: number;
  startLongitude: number;
  endLatitude: number;
  endLongitude: number;

  billboardsCount: number;
  distanceBetweenBoards?: number;

  direction: BillboardDirection;
  status?: RoadPackageStatus;

  billboardPoints?: RoadPackageBillboardPoint[];

  billboardDefaults: RoadPackageBillboardDefaults;
};

export type UpdateRoadPackagePayload = Partial<CreateRoadPackagePayload>;

export type ListRoadPackagesParams = {
  page?: number;
  limit?: number;
  search?: string;
  status?: RoadPackageStatus;
};

export type RejectRoadPackagePayload = {
  reason: string;
};

export type PaginatedRoadPackagesResponse = {
  data: RoadPackage[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
  };
};
