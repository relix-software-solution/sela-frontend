import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

import { API_BASE_URL } from "@/lib/public-api";

import { refreshCustomerToken } from "@/features/customer-auth/customer-auth.api";

import { useCustomerAuthStore } from "@/stores/customer-auth.store";

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

export const customerApi = axios.create({
  baseURL: API_BASE_URL,

  headers: {
    "Content-Type": "application/json",
  },
});

let isRefreshing = false;

let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
      return;
    }

    if (token) {
      promise.resolve(token);
    }
  });

  failedQueue = [];
}

customerApi.interceptors.request.use((config) => {
  const token = useCustomerAuthStore.getState().accessToken;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

customerApi.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    const status = error.response?.status;

    const isLogoutRequest = originalRequest.url?.includes("/auth/logout");

    if (status !== 401 || originalRequest._retry || isLogoutRequest) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const store = useCustomerAuthStore.getState();

    const refreshToken = store.refreshToken;

    if (!refreshToken) {
      store.logoutCustomer();

      redirectCustomerToLogin();

      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({
          resolve: (newToken: string) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;

            resolve(customerApi(originalRequest));
          },

          reject,
        });
      });
    }

    isRefreshing = true;

    try {
      const refreshResponse = await refreshCustomerToken(refreshToken);

      const newAccessToken = refreshResponse.accessToken;

      const newRefreshToken = refreshResponse.refreshToken;

      store.setCustomerTokens({
        accessToken: newAccessToken,

        refreshToken: newRefreshToken,
      });

      processQueue(null, newAccessToken);

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

      return customerApi(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);

      store.logoutCustomer();

      redirectCustomerToLogin();

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

function redirectCustomerToLogin() {
  if (typeof window === "undefined") {
    return;
  }

  if (window.location.pathname.startsWith("/customer/login")) {
    return;
  }

  const redirect = encodeURIComponent(
    `${window.location.pathname}${window.location.search}`,
  );

  window.location.assign(`/customer/login?redirect=${redirect}`);
}
