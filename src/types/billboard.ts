export type BillboardStatus =
  | "DRAFT"
  | "PENDING"
  | "PENDING_APPROVAL"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "ARCHIVED"
  | string;

export type BillboardType =
  | "DIGITAL"
  | "PRINTED"
  | "AD_CAR"
  | "D_THREE"
  | string;

export type PrintedSubtype = "FLEX" | "STANDARD" | string;

export type BillboardDirection =
  | "UNKNOWN"
  | "GOING"
  | "RETURN"
  | "BOTH"
  | string;

export type PricingUnit =
  | "HOUR"
  | "DAY"
  | "WEEK"
  | "MONTH"
  | "YEAR"
  | "CUSTOM"
  | string;

export type MediaType = "IMAGE" | "VIDEO" | string;

export type BillboardCompany = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  status?: string;
};

export type BillboardMedia = {
  id: string;
  billboardId?: string;
  url: string;
  type: MediaType;
  isMain?: boolean;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type Billboard = {
  id: string;

  companyId?: string | null;
  roadPackageId?: string | null;

  title: string;
  description?: string | null;

  country?: string | null;
  province?: string | null;
  city?: string | null;
  addressText?: string | null;

  latitude?: number | string | null;
  longitude?: number | string | null;

  width?: number | string | null;
  height?: number | string | null;

  type?: BillboardType;
  direction?: BillboardDirection;
  printedSubtype?: PrintedSubtype | null;

  hasLighting?: boolean;
  lightingPrice?: number | string | null;

  /**
   * Old / fallback price
   */
  price?: number | string | null;

  /**
   * New default pricing for DIGITAL / AD_CAR / D_THREE / non-printed types
   */
  localPrice?: number | string | null;
  internationalPrice?: number | string | null;

  /**
   * New PRINTED pricing flow
   * FLEX = localFlexPrice / internationalFlexPrice
   * STANDARD = FLEX + standard added value
   */
  localFlexPrice?: number | string | null;
  internationalFlexPrice?: number | string | null;
  localStandardAddedValue?: number | string | null;
  internationalStandardAddedValue?: number | string | null;

  /**
   * Digital only
   */
  displayDurationSeconds?: number | string | null;

  pricingUnit?: PricingUnit;
  currency?: string | null;
  taxRatePercent?: number | string | null;

  isPackageOnly?: boolean;

  facingAngle?: number;
  isDoubleSided?: boolean;

  status?: BillboardStatus;
  rejectionReason?: string | null;
  approvedAt?: string | null;

  company?: BillboardCompany | null;

  media?: BillboardMedia[];
  mainImage?: BillboardMedia | null;

  createdAt?: string;
  updatedAt?: string;
};

export type ListAdminBillboardsParams = {
  page?: number;
  limit?: number;
};

export type ListPartnerBillboardsParams = {
  page?: number;
  limit?: number;
};

export type CreateBillboardPayload = {
  title: string;

  country: string;
  province: string;
  city: string;
  addressText?: string | null;

  latitude: number;
  longitude: number;

  type: BillboardType;
  direction?: BillboardDirection;
  printedSubtype?: PrintedSubtype | null;

  width?: number;
  height?: number;

  description?: string;

  hasLighting: boolean;
  lightingPrice?: number | null;

  /**
   * Old / fallback price
   */
  price?: number;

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
   * Digital only
   */
  displayDurationSeconds?: number | null;

  pricingUnit: PricingUnit;
  currency: string;
  taxRatePercent?: number;

  isPackageOnly?: boolean;

  submitForApproval?: boolean;
};

export type UpdateBillboardPayload = Partial<CreateBillboardPayload>;

export type AddBillboardMediaPayload = {
  url: string;
  type: MediaType;
  isMain?: boolean;
  sortOrder?: number;
};

export type UpdateBillboardMediaPayload = Partial<{
  isMain: boolean;
  sortOrder: number;
}>;

export type RejectBillboardPayload = {
  reason: string;
};

export type UnavailablePeriod = {
  id: string;
  billboardId: string;
  startDate: string;
  endDate: string;
  reason?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateUnavailablePeriodPayload = {
  startDate: string;
  endDate: string;
  reason?: string;
};
