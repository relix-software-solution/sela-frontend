import { unwrapApiData } from "@/lib/axios";
import { customerApi } from "@/lib/customer-api";
import type { PaginatedResponse } from "@/types/api";
import type { BookingRequest } from "@/types/booking";

export type ListCustomerBookingRequestsParams = {
  page?: number;
  limit?: number;
};

export async function listCustomerBookingRequests(
  params: ListCustomerBookingRequestsParams = {},
) {
  const response = await customerApi.get<
    | PaginatedResponse<BookingRequest>
    | BookingRequest[]
    | {
        data: PaginatedResponse<BookingRequest> | BookingRequest[];
      }
  >("/customer/booking-requests", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });

  const data = unwrapApiData<
    PaginatedResponse<BookingRequest> | BookingRequest[]
  >(response);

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

export async function getCustomerBookingRequest(bookingRequestId: string) {
  const response = await customerApi.get<
    BookingRequest | { data: BookingRequest }
  >(`/customer/booking-requests/${bookingRequestId}`);

  return unwrapApiData<BookingRequest>(response);
}

export async function cancelCustomerBookingRequest(bookingRequestId: string) {
  const response = await customerApi.patch<
    BookingRequest | { data: BookingRequest }
  >(`/customer/booking-requests/${bookingRequestId}/cancel`, {});

  return unwrapApiData<BookingRequest>(response);
}
