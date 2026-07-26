import axios, {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";

import { useAuthStore } from "@/stores/auth.store";

import { getLoginRouteByRole } from "@/constants/routes";

import type { ApiErrorResponse } from "@/types/api";

import type { AuthResponse } from "@/features/auth/auth.types";

import { API_BASE_URL } from "@/lib/public-api";

export const api = axios.create({
  baseURL: API_BASE_URL,

  headers: {
    "Content-Type": "application/json",
  },
});

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

let isRefreshing = false;

let refreshQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

function resolveRefreshQueue(token: string) {
  refreshQueue.forEach((item) => item.resolve(token));

  refreshQueue = [];
}

function rejectRefreshQueue(error: unknown) {
  refreshQueue.forEach((item) => item.reject(error));

  refreshQueue = [];
}

function isLogoutEndpoint(url?: string) {
  return Boolean(url?.includes("/auth/logout"));
}

function unwrapRefreshResponse(
  payload:
    | AuthResponse
    | {
        data: AuthResponse;
      },
) {
  if (payload && typeof payload === "object" && "data" in payload) {
    return payload.data;
  }

  return payload as AuthResponse;
}

async function requestRefreshToken(refreshToken: string) {
  const response = await axios.post<
    | AuthResponse
    | {
        data: AuthResponse;
      }
  >(
    `${API_BASE_URL}/auth/refresh`,

    {
      refreshToken,
    },

    {
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  return unwrapRefreshResponse(response.data);
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response: AxiosResponse) => response,

  async (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status;

    const originalRequest = error.config as RetriableRequestConfig | undefined;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    const authState = useAuthStore.getState();

    const refreshToken = authState.refreshToken;

    const previousRole = authState.role;

    if (
      status !== 401 ||
      originalRequest._retry ||
      isLogoutEndpoint(originalRequest.url) ||
      !refreshToken
    ) {
      if (status === 401) {
        authState.logout();

        redirectToLogin(previousRole);
      }

      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        refreshQueue.push({
          resolve: (newAccessToken: string) => {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

            resolve(api(originalRequest));
          },

          reject,
        });
      });
    }

    isRefreshing = true;

    try {
      const refreshedAuth = await requestRefreshToken(refreshToken);

      authState.setTokens({
        accessToken: refreshedAuth.accessToken,

        refreshToken: refreshedAuth.refreshToken,
      });

      if (refreshedAuth.user) {
        authState.setUser(refreshedAuth.user);
      }

      originalRequest.headers.Authorization = `Bearer ${refreshedAuth.accessToken}`;

      resolveRefreshQueue(refreshedAuth.accessToken);

      return api(originalRequest);
    } catch (refreshError) {
      rejectRefreshQueue(refreshError);

      authState.logout();

      redirectToLogin(previousRole);

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

function redirectToLogin(role?: string | null) {
  if (typeof window === "undefined") {
    return;
  }

  const pathname = window.location.pathname;

  if (pathname.includes("/login")) {
    return;
  }

  const loginRoute = getLoginRouteByRole(role);

  const redirect = encodeURIComponent(
    `${window.location.pathname}${window.location.search}`,
  );

  window.location.assign(`${loginRoute}?redirect=${redirect}`);
}

export function getApiErrorMessage(error: unknown) {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const message = error.response?.data?.message;

    if (Array.isArray(message)) {
      return message.join(", ");
    }

    return (
      message ||
      error.response?.data?.error ||
      (error.response?.status === 401 ? "Invalid email or password." : null) ||
      error.message ||
      "Something went wrong"
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong";
}

export function unwrapApiData<T>(
  response: AxiosResponse<
    | T
    | {
        data: T;
      }
  >,
): T {
  const payload = response.data;

  if (payload && typeof payload === "object" && "data" in payload) {
    return payload.data as T;
  }

  return payload as T;
}
