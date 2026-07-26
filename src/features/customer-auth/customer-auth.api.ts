import { unwrapApiData } from "@/lib/axios";

import { publicApi } from "@/lib/public-api";

import type { User } from "@/types/user";

export type CustomerLoginPayload = {
  email: string;
  password: string;
};

export type CustomerRegisterPayload = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export type CustomerAuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

export type CustomerRefreshResponse = {
  accessToken: string;
  refreshToken: string;
  user?: User;
};

export async function loginCustomer(payload: CustomerLoginPayload) {
  const response = await publicApi.post<
    | CustomerAuthResponse
    | {
        data: CustomerAuthResponse;
      }
  >("/auth/login", payload);

  return unwrapApiData<CustomerAuthResponse>(response);
}

export async function registerCustomer(payload: CustomerRegisterPayload) {
  const response = await publicApi.post<
    | CustomerAuthResponse
    | {
        data: CustomerAuthResponse;
      }
  >("/auth/register/customer", payload);

  return unwrapApiData<CustomerAuthResponse>(response);
}

export async function refreshCustomerToken(refreshToken: string) {
  const response = await publicApi.post<
    | CustomerRefreshResponse
    | {
        data: CustomerRefreshResponse;
      }
  >("/auth/refresh", {
    refreshToken,
  });

  return unwrapApiData<CustomerRefreshResponse>(response);
}
