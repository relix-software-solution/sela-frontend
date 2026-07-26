import type { Billboard } from "@/types/billboard";

export type OfferStatus =
  | "DRAFT"
  | "PENDING"
  | "PENDING_APPROVAL"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "ARCHIVED"
  | string;

export type OfferCompany = {
  id: string;
  name: string;
  status?: string;
};

export type OfferItem = {
  id: string;
  offerId: string;
  billboardId: string;

  localPriceSnapshot?: number | string | null;
  internationalPriceSnapshot?: number | string | null;

  /**
   * Fallback للداتا القديمة.
   */
  priceSnapshot?: number | string | null;

  createdAt?: string;
  updatedAt?: string;

  billboard?: Billboard | null;
};

export type Offer = {
  id: string;
  companyId: string;

  title: string;
  description?: string | null;

  startsAt: string;
  endsAt: string;

  localOriginalTotalPrice?: number | string | null;
  internationalOriginalTotalPrice?: number | string | null;

  localDiscountedTotalPrice?: number | string | null;
  internationalDiscountedTotalPrice?: number | string | null;

  localDiscountAmount?: number | string | null;
  internationalDiscountAmount?: number | string | null;

  /**
   * Fallback للحقول القديمة.
   */
  originalTotalPrice?: number | string | null;
  discountedTotalPrice?: number | string | null;
  discountAmount?: number | string | null;

  currency: string;

  status: OfferStatus;
  rejectionReason?: string | null;
  approvedAt?: string | null;

  company?: OfferCompany | null;

  items?: OfferItem[];

  _count?: {
    items?: number;
  };

  createdAt?: string;
  updatedAt?: string;
};

export type PaginatedOffersResponse = {
  data: Offer[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
  };
};

export type ListOffersParams = {
  page?: number;
  limit?: number;
  status?: OfferStatus;
  activeOnly?: boolean;
  search?: string;
  companyId?: string;
};

export type CreateOfferPayload = {
  title: string;
  description?: string;
  startsAt: string;
  endsAt: string;

  localDiscountedTotalPrice: number;
  internationalDiscountedTotalPrice: number;

  currency: string;
  billboardIds: string[];
  submitForApproval?: boolean;
};

export type UpdateOfferPayload = Partial<CreateOfferPayload>;

export type RejectOfferPayload = {
  reason: string;
};
