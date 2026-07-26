import { api } from "@/lib/axios";
import type {
  CreateOfferPayload,
  ListOffersParams,
  Offer,
  PaginatedOffersResponse,
  RejectOfferPayload,
  UpdateOfferPayload,
} from "@/types/offer";

type ApiResponse<T> = {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
};

function buildQuery(params: ListOffersParams = {}) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;

    searchParams.set(key, String(value));
  });

  const query = searchParams.toString();

  return query ? `?${query}` : "";
}

function normalizeOffersResponse(
  payload: Offer[] | PaginatedOffersResponse,
  fallbackPage = 1,
  fallbackLimit = 20,
): PaginatedOffersResponse {
  if (Array.isArray(payload)) {
    return {
      data: payload,
      meta: {
        page: fallbackPage,
        limit: fallbackLimit,
        total: payload.length,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };
  }

  return payload;
}

/* Partner Offers */

export async function createPartnerOffer(payload: CreateOfferPayload) {
  const response = await api.post<ApiResponse<Offer>>(
    "/partner/offers",
    payload,
  );

  return response.data.data;
}

export async function listPartnerOffers(params: ListOffersParams = {}) {
  const response = await api.get<
    ApiResponse<Offer[] | PaginatedOffersResponse>
  >(`/partner/offers${buildQuery(params)}`);

  return normalizeOffersResponse(
    response.data.data,
    params.page ?? 1,
    params.limit ?? 20,
  );
}

export async function getPartnerOffer(offerId: string) {
  const response = await api.get<ApiResponse<Offer>>(
    `/partner/offers/${offerId}`,
  );

  return response.data.data;
}

export async function updatePartnerOffer(
  offerId: string,
  payload: UpdateOfferPayload,
) {
  const response = await api.patch<ApiResponse<Offer>>(
    `/partner/offers/${offerId}`,
    payload,
  );

  return response.data.data;
}

export async function submitPartnerOffer(offerId: string) {
  const response = await api.patch<ApiResponse<Offer>>(
    `/partner/offers/${offerId}/submit`,
  );

  return response.data.data;
}

export async function deletePartnerOffer(offerId: string) {
  const response = await api.delete<ApiResponse<Offer>>(
    `/partner/offers/${offerId}`,
  );

  return response.data.data;
}

/* Admin Offers */

export async function listAdminOffers(params: ListOffersParams = {}) {
  const response = await api.get<
    ApiResponse<Offer[] | PaginatedOffersResponse>
  >(`/admin/offers${buildQuery(params)}`);

  return normalizeOffersResponse(
    response.data.data,
    params.page ?? 1,
    params.limit ?? 20,
  );
}

export async function getAdminOffer(offerId: string) {
  const response = await api.get<ApiResponse<Offer>>(
    `/admin/offers/${offerId}`,
  );

  return response.data.data;
}

export async function approveAdminOffer(offerId: string) {
  const response = await api.patch<ApiResponse<Offer>>(
    `/admin/offers/${offerId}/approve`,
  );

  return response.data.data;
}

export async function rejectAdminOffer(
  offerId: string,
  payload: RejectOfferPayload,
) {
  const response = await api.patch<ApiResponse<Offer>>(
    `/admin/offers/${offerId}/reject`,
    payload,
  );

  return response.data.data;
}

export async function archiveAdminOffer(offerId: string) {
  const response = await api.patch<ApiResponse<Offer>>(
    `/admin/offers/${offerId}/archive`,
  );

  return response.data.data;
}

/* Public Offers */

export async function listPublicOffers(params: ListOffersParams = {}) {
  const response = await api.get<
    ApiResponse<Offer[] | PaginatedOffersResponse>
  >(`/public/offers${buildQuery(params)}`);

  return normalizeOffersResponse(
    response.data.data,
    params.page ?? 1,
    params.limit ?? 20,
  );
}

export async function getPublicOffer(offerId: string) {
  const response = await api.get<ApiResponse<Offer>>(
    `/public/offers/${offerId}`,
  );

  return response.data.data;
}
