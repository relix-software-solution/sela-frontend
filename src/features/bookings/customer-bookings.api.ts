import { unwrapApiData } from "@/lib/axios";
import { customerApi } from "@/lib/customer-api";
import type { PaginatedResponse } from "@/types/api";
import type {
  BookingRequest,
  CreateCustomerBookingMultipartPayload,
  CreateCustomerBookingPayload,
  CustomerBookingState,
  CustomerInstallationUnit,
  ListCustomerBookingsParams,
  UploadInstallationUnitCreativePayload,
} from "@/types/booking";

function normalizePaginatedBookings(
  data: PaginatedResponse<BookingRequest> | BookingRequest[],
  params: ListCustomerBookingsParams = {},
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

export async function createCustomerBooking(
  payload: CreateCustomerBookingPayload,
) {
  const response = await customerApi.post<
    BookingRequest | { data: BookingRequest }
  >("/customer/bookings", payload);

  return unwrapApiData<BookingRequest>(response);
}

export async function createCustomerBookingMultipart(
  payload: CreateCustomerBookingMultipartPayload,
) {
  const formData = new FormData();

  formData.append("metadata", JSON.stringify(payload.metadata));

  payload.creatives.forEach((creative) => {
    if (creative.creativeImage) {
      formData.append(
        `creativeImage_${creative.billboardId}`,
        creative.creativeImage,
      );
    }

    if (creative.creativeFile) {
      formData.append(
        `creativeFile_${creative.billboardId}`,
        creative.creativeFile,
      );
    }
  });

  if (payload.commercialRegistry) {
    formData.append("commercialRegistry", payload.commercialRegistry);
  }

  const response = await customerApi.post<
    BookingRequest | { data: BookingRequest }
  >("/customer/bookings/multipart", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return unwrapApiData<BookingRequest>(response);
}

export async function listCustomerBookings(
  params: ListCustomerBookingsParams = {},
) {
  const response = await customerApi.get<
    | PaginatedResponse<BookingRequest>
    | BookingRequest[]
    | { data: PaginatedResponse<BookingRequest> | BookingRequest[] }
  >("/customer/bookings", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });

  const data = unwrapApiData<
    PaginatedResponse<BookingRequest> | BookingRequest[]
  >(response);

  return normalizePaginatedBookings(data, params);
}

export async function getCustomerBooking(bookingRequestId: string) {
  const response = await customerApi.get<
    BookingRequest | { data: BookingRequest }
  >(`/customer/bookings/${bookingRequestId}`);

  return unwrapApiData<BookingRequest>(response);
}

export async function getCustomerBookingState(bookingRequestId: string) {
  const response = await customerApi.get<
    CustomerBookingState | { data: CustomerBookingState }
  >(`/customer/bookings/${bookingRequestId}/state`);

  return unwrapApiData<CustomerBookingState>(response);
}

export async function uploadCustomerInstallationUnitCreativeFromBooking(
  payload: UploadInstallationUnitCreativePayload,
) {
  const formData = new FormData();

  if (payload.creativeImage) {
    formData.append("creativeImage", payload.creativeImage);
  }

  if (payload.creativeFile) {
    formData.append("creativeFile", payload.creativeFile);
  }

  if (payload.customerNotes) {
    formData.append("customerNotes", payload.customerNotes);
  }

  const response = await customerApi.post<
    CustomerInstallationUnit | { data: CustomerInstallationUnit }
  >(
    `/customer/installation-units/${payload.installationUnitId}/creative/upload`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return unwrapApiData<CustomerInstallationUnit>(response);
}

export async function cancelCustomerBooking(bookingRequestId: string) {
  const response = await customerApi.patch<
    BookingRequest | { data: BookingRequest }
  >(`/customer/bookings/${bookingRequestId}/cancel`);

  return unwrapApiData<BookingRequest>(response);
}

/**
 * Backward-compatible alias for old code.
 */
export type CreateCustomerBookingRequestPayload = Omit<
  CreateCustomerBookingPayload,
  "items"
> & {
  startDate: string;
  endDate: string;
};

export async function createCustomerBookingRequest(
  billboardId: string,
  payload: CreateCustomerBookingRequestPayload,
) {
  return createCustomerBooking({
    customerCompany: payload.customerCompany,
    customerNotes: payload.customerNotes,
    customerCompanyScope: payload.customerCompanyScope,
    customerSector: payload.customerSector,
    items: [
      {
        itemType: "BILLBOARD",
        billboardId,
        startDate: payload.startDate,
        endDate: payload.endDate,
      },
    ],
  });
}
