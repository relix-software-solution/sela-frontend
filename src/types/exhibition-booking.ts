import type {
  Exhibition,
  ExhibitionBooth,
  ExhibitionBoothSetupOption,
  ExhibitionSetupPricingMode,
} from "@/types/exhibition";

export type ExhibitionBookingStatus =
  | "PENDING_REVIEW"
  | "PARTIALLY_APPROVED"
  | "APPROVED"
  | "PARTIALLY_REJECTED"
  | "REJECTED"
  | "CANCELLED";

export type ExhibitionBookingItemStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export type ExhibitionSetupQuoteStatus =
  | "NOT_REQUIRED"
  | "PENDING"
  | "CUSTOMER_APPROVAL"
  | "ACCEPTED"
  | "REJECTED";

export type CustomerCompanyScope = "LOCAL" | "INTERNATIONAL";
export type CustomerSector = "PRIVATE" | "PUBLIC";

export type CreateExhibitionBookingPayload = {
  items: Array<{
    boothId: string;
    setupOptionId?: string;
  }>;
  customerCompany?: string;
  customerNotes?: string;
  commercialRegistryUrl?: string;
  customerCompanyScope: CustomerCompanyScope;
  customerSector?: CustomerSector;
};

export type ExhibitionBookingItem = {
  id: string;
  bookingRequestId?: string;
  bookingId?: string;
  exhibitionBookingId?: string;

  boothId?: string;
  booth?: ExhibitionBooth | null;

  setupOptionId?: string | null;
  setupOption?: ExhibitionBoothSetupOption | null;

  exhibitionId?: string;
  exhibition?: Exhibition | null;

  status?: ExhibitionBookingItemStatus;

  customerCompany?: string | null;
  customerNotes?: string | null;
  customerCompanyScope?: CustomerCompanyScope | null;
  customerSector?: CustomerSector | null;

  priceSnapshot?: string | number | null;
  localPriceSnapshot?: string | number | null;
  internationalPriceSnapshot?: string | number | null;
  setupPriceSnapshot?: string | number | null;
  boothBasePriceSnapshot?: string | number | null;

  setupOptionTitleSnapshot?: string | null;
  setupOptionDescriptionSnapshot?: string | null;
  setupPricingModeSnapshot?: ExhibitionSetupPricingMode | null;
  setupLocalPriceSnapshot?: string | number | null;
  setupInternationalPriceSnapshot?: string | number | null;
  selectedSetupPriceSnapshot?: string | number | null;

  requiresSetupQuote?: boolean;
  setupQuoteStatus?: ExhibitionSetupQuoteStatus;
  quotedSetupPrice?: string | number | null;
  quotedAt?: string | null;
  quoteAcceptedAt?: string | null;
  quoteRejectedAt?: string | null;
  finalItemTotalSnapshot?: string | number | null;

  currency?: string | null;
  partnerNotes?: string | null;

  createdAt?: string;
  updatedAt?: string;
  approvedAt?: string | null;
  rejectedAt?: string | null;

  bookingRequest?: {
    id: string;
    customerId?: string;
    status?: ExhibitionBookingStatus;
    customerFullName?: string;
    customerCompany?: string | null;
    customerNotes?: string | null;
    customerCompanyScope?: CustomerCompanyScope | null;
    customerSector?: CustomerSector | null;
    createdAt?: string;
    exhibition?: Exhibition | null;
  } | null;
};

export type ExhibitionBooking = {
  id: string;
  exhibitionId?: string;
  exhibition?: Exhibition | null;
  companyId?: string;
  customerId?: string;
  customerFullName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerCompany?: string | null;
  customerNotes?: string | null;
  customerCompanyScope?: CustomerCompanyScope | null;
  customerSector?: CustomerSector | null;
  commercialRegistryUrl?: string | null;
  subtotalBeforeTax?: string | number | null;
  totalTaxAmount?: string | number | null;
  totalAfterTax?: string | number | null;
  status?: ExhibitionBookingStatus;
  items?: ExhibitionBookingItem[];
  createdAt?: string;
  updatedAt?: string;
  cancelledAt?: string | null;
};

export type ListCustomerExhibitionBookingsParams = {
  page?: number;
  limit?: number;
};

export type ListPartnerExhibitionBookingItemsParams = {
  page?: number;
  limit?: number;
  status?: ExhibitionBookingItemStatus;
};

export type RejectExhibitionBookingItemPayload = {
  partnerNotes: string;
};

export type SetExhibitionBookingItemSetupQuotePayload = {
  quotedSetupPrice: number;
  partnerNotes?: string;
};

export type ListAdminExhibitionBookingsParams = {
  page?: number;
  limit?: number;
  status?: ExhibitionBookingStatus;
};
