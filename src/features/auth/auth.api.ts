import { api, unwrapApiData } from "@/lib/axios";

import { publicApi } from "@/lib/public-api";

import type {
  AuthResponse,
  LoginPayload,
  MeResponse,
  RefreshTokenPayload,
  RegisterCustomerPayload,
} from "./auth.types";

export async function login(payload: LoginPayload) {
  const response = await publicApi.post<
    | AuthResponse
    | {
        data: AuthResponse;
      }
  >("/auth/login", payload);

  return unwrapApiData<AuthResponse>(response);
}

export async function registerCustomer(payload: RegisterCustomerPayload) {
  const response = await publicApi.post<
    | AuthResponse
    | {
        data: AuthResponse;
      }
  >("/auth/register/customer", payload);

  return unwrapApiData<AuthResponse>(response);
}

export async function refreshToken(payload: RefreshTokenPayload) {
  const response = await publicApi.post<
    | AuthResponse
    | {
        data: AuthResponse;
      }
  >("/auth/refresh", payload);

  return unwrapApiData<AuthResponse>(response);
}

export async function getMe() {
  const response = await api.get<
    | MeResponse
    | {
        data: MeResponse;
      }
  >("/auth/me");

  return unwrapApiData<MeResponse>(response);
}

export async function getMeWithAccessToken(accessToken: string) {
  const response = await publicApi.get<
    | MeResponse
    | {
        data: MeResponse;
      }
  >("/auth/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return unwrapApiData<MeResponse>(response);
}

export async function logoutRequest() {
  const response = await api.post("/auth/logout");

  return response.data;
}
