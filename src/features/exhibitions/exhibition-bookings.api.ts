import { api, unwrapApiData } from "@/lib/axios";
import { customerApi } from "@/lib/customer-api";
import type { PaginatedResponse } from "@/types/api";
import type {
  CreateExhibitionBookingPayload,
  ExhibitionBooking,
  ExhibitionBookingItem,
  ListAdminExhibitionBookingsParams,
  ListCustomerExhibitionBookingsParams,
  ListPartnerExhibitionBookingItemsParams,
  RejectExhibitionBookingItemPayload,
  SetExhibitionBookingItemSetupQuotePayload,
} from "@/types/exhibition-booking";

function toPaginated<T>(
  data: PaginatedResponse<T> | T[],
  params: { page?: number; limit?: number },
): PaginatedResponse<T> {
  if (Array.isArray(data)) {
    return {
      data,
      meta: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        total: data.length,
        totalPages: 1,
      },
    };
  }

  return data;
}

/* ---------------- Customer ---------------- */

export async function createCustomerExhibitionBooking({
  exhibitionId,
  payload,
}: {
  exhibitionId: string;
  payload: CreateExhibitionBookingPayload;
}) {
  const response = await customerApi.post<
    ExhibitionBooking | { data: ExhibitionBooking }
  >(`/customer/exhibitions/${exhibitionId}/bookings`, payload);

  return unwrapApiData<ExhibitionBooking>(response);
}

export async function listCustomerExhibitionBookings(
  params: ListCustomerExhibitionBookingsParams = {},
) {
  const response = await customerApi.get<
    | PaginatedResponse<ExhibitionBooking>
    | ExhibitionBooking[]
    | { data: PaginatedResponse<ExhibitionBooking> | ExhibitionBooking[] }
  >("/customer/exhibition-bookings", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });

  const data = unwrapApiData<
    PaginatedResponse<ExhibitionBooking> | ExhibitionBooking[]
  >(response);

  return toPaginated(data, params);
}

export async function getCustomerExhibitionBooking(bookingId: string) {
  const response = await customerApi.get<
    ExhibitionBooking | { data: ExhibitionBooking }
  >(`/customer/exhibition-bookings/${bookingId}`);

  return unwrapApiData<ExhibitionBooking>(response);
}

export async function cancelCustomerExhibitionBooking(bookingId: string) {
  const response = await customerApi.patch<
    ExhibitionBooking | { data: ExhibitionBooking }
  >(`/customer/exhibition-bookings/${bookingId}/cancel`);

  return unwrapApiData<ExhibitionBooking>(response);
}

export async function acceptCustomerExhibitionSetupQuote(itemId: string) {
  const response = await customerApi.patch<
    ExhibitionBookingItem | { data: ExhibitionBookingItem }
  >(`/customer/exhibition-booking-items/${itemId}/setup-quote/accept`);

  return unwrapApiData<ExhibitionBookingItem>(response);
}

export async function rejectCustomerExhibitionSetupQuote(itemId: string) {
  const response = await customerApi.patch<
    ExhibitionBookingItem | { data: ExhibitionBookingItem }
  >(`/customer/exhibition-booking-items/${itemId}/setup-quote/reject`);

  return unwrapApiData<ExhibitionBookingItem>(response);
}

/* ---------------- Partner ---------------- */

export async function listPartnerExhibitionBookingItems(
  params: ListPartnerExhibitionBookingItemsParams = {},
) {
  const response = await api.get<
    | PaginatedResponse<ExhibitionBookingItem>
    | ExhibitionBookingItem[]
    | {
        data:
          | PaginatedResponse<ExhibitionBookingItem>
          | ExhibitionBookingItem[];
      }
  >("/partner/exhibition-booking-items", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      status: params.status,
    },
  });

  const data = unwrapApiData<
    PaginatedResponse<ExhibitionBookingItem> | ExhibitionBookingItem[]
  >(response);

  return toPaginated(data, params);
}

export async function getPartnerExhibitionBookingItem(itemId: string) {
  const response = await api.get<
    ExhibitionBookingItem | { data: ExhibitionBookingItem }
  >(`/partner/exhibition-booking-items/${itemId}`);

  return unwrapApiData<ExhibitionBookingItem>(response);
}

export async function setPartnerExhibitionBookingItemSetupQuote({
  itemId,
  payload,
}: {
  itemId: string;
  payload: SetExhibitionBookingItemSetupQuotePayload;
}) {
  const response = await api.patch<
    ExhibitionBookingItem | { data: ExhibitionBookingItem }
  >(`/partner/exhibition-booking-items/${itemId}/setup-quote`, payload);

  return unwrapApiData<ExhibitionBookingItem>(response);
}

export async function approvePartnerExhibitionBookingItem(itemId: string) {
  const response = await api.patch<
    ExhibitionBookingItem | { data: ExhibitionBookingItem }
  >(`/partner/exhibition-booking-items/${itemId}/approve`);

  return unwrapApiData<ExhibitionBookingItem>(response);
}

export async function rejectPartnerExhibitionBookingItem({
  itemId,
  payload,
}: {
  itemId: string;
  payload: RejectExhibitionBookingItemPayload;
}) {
  const response = await api.patch<
    ExhibitionBookingItem | { data: ExhibitionBookingItem }
  >(`/partner/exhibition-booking-items/${itemId}/reject`, payload);

  return unwrapApiData<ExhibitionBookingItem>(response);
}

/* ---------------- Admin ---------------- */

export async function listAdminExhibitionBookings(
  params: ListAdminExhibitionBookingsParams = {},
) {
  const response = await api.get<
    | PaginatedResponse<ExhibitionBooking>
    | ExhibitionBooking[]
    | { data: PaginatedResponse<ExhibitionBooking> | ExhibitionBooking[] }
  >("/admin/exhibition-bookings", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      status: params.status,
    },
  });

  const data = unwrapApiData<
    PaginatedResponse<ExhibitionBooking> | ExhibitionBooking[]
  >(response);

  return toPaginated(data, params);
}

export async function getAdminExhibitionBooking(bookingId: string) {
  const response = await api.get<
    ExhibitionBooking | { data: ExhibitionBooking }
  >(`/admin/exhibition-bookings/${bookingId}`);

  return unwrapApiData<ExhibitionBooking>(response);
}
