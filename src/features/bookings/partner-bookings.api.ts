import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  BookingItem,
  ListPartnerBookingItemsParams,
  RejectBookingItemPayload,
} from "@/types/booking";

function normalizePaginatedBookingItems(
  data: PaginatedResponse<BookingItem> | BookingItem[],
  params: ListPartnerBookingItemsParams = {},
): PaginatedResponse<BookingItem> {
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

export async function listPartnerBookingItems(
  params: ListPartnerBookingItemsParams = {},
) {
  const response = await api.get<
    | PaginatedResponse<BookingItem>
    | BookingItem[]
    | { data: PaginatedResponse<BookingItem> | BookingItem[] }
  >("/partner/booking-items", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      status: params.status,
    },
  });

  const data = unwrapApiData<PaginatedResponse<BookingItem> | BookingItem[]>(
    response,
  );

  return normalizePaginatedBookingItems(data, params);
}

export async function getPartnerBookingItem(bookingItemId: string) {
  const response = await api.get<BookingItem | { data: BookingItem }>(
    `/partner/booking-items/${bookingItemId}`,
  );

  return unwrapApiData<BookingItem>(response);
}

export async function approvePartnerBookingItem(bookingItemId: string) {
  const response = await api.patch<BookingItem | { data: BookingItem }>(
    `/partner/booking-items/${bookingItemId}/approve`,
  );

  return unwrapApiData<BookingItem>(response);
}

export async function rejectPartnerBookingItem(
  bookingItemId: string,
  payload: RejectBookingItemPayload,
) {
  const response = await api.patch<BookingItem | { data: BookingItem }>(
    `/partner/booking-items/${bookingItemId}/reject`,
    payload,
  );

  return unwrapApiData<BookingItem>(response);
}
