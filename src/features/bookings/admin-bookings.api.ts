import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  BookingRequest,
  ListAdminBookingRequestsParams,
} from "@/types/booking";

function normalizePaginatedBookings(
  data: PaginatedResponse<BookingRequest> | BookingRequest[],
  params: ListAdminBookingRequestsParams = {},
): PaginatedResponse<BookingRequest> {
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

export async function listAdminBookingRequests(
  params: ListAdminBookingRequestsParams = {},
) {
  const response = await api.get<
    | PaginatedResponse<BookingRequest>
    | BookingRequest[]
    | { data: PaginatedResponse<BookingRequest> | BookingRequest[] }
  >("/admin/bookings", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      status: params.status,
    },
  });

  const data = unwrapApiData<
    PaginatedResponse<BookingRequest> | BookingRequest[]
  >(response);

  return normalizePaginatedBookings(data, params);
}

export async function getAdminBookingRequest(bookingRequestId: string) {
  const response = await api.get<BookingRequest | { data: BookingRequest }>(
    `/admin/bookings/${bookingRequestId}`,
  );

  return unwrapApiData<BookingRequest>(response);
}
