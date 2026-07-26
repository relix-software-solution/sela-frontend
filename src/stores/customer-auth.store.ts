"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { User } from "@/types/user";

type CustomerAuthState = {
  user: User | null;

  accessToken: string | null;
  refreshToken: string | null;

  isAuthenticated: boolean;
  hasHydrated: boolean;

  setHasHydrated: (value: boolean) => void;

  setCustomerAuth: (payload: {
    user: User;
    accessToken: string;
    refreshToken: string;
  }) => void;

  setCustomerTokens: (payload: {
    accessToken: string;
    refreshToken: string;
  }) => void;

  logoutCustomer: () => void;
};

if (typeof window !== "undefined") {
  window.localStorage.removeItem("sela-customer-auth");
}

export const useCustomerAuthStore = create<CustomerAuthState>()(
  persist(
    (set) => ({
      user: null,

      accessToken: null,
      refreshToken: null,

      isAuthenticated: false,
      hasHydrated: false,

      setHasHydrated: (value) => {
        set({
          hasHydrated: value,
        });
      },

      setCustomerAuth: ({ user, accessToken, refreshToken }) => {
        set({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
        });
      },

      setCustomerTokens: ({ accessToken, refreshToken }) => {
        set({
          accessToken,
          refreshToken,
          isAuthenticated: true,
        });
      },

      logoutCustomer: () => {
        set({
          user: null,

          accessToken: null,
          refreshToken: null,

          isAuthenticated: false,
        });
      },
    }),

    {
      name: "sela-customer-auth-v2",

      storage: createJSONStorage(() => sessionStorage),

      partialize: (state) => ({
        user: state.user,

        accessToken: state.accessToken,

        refreshToken: state.refreshToken,

        isAuthenticated: state.isAuthenticated,
      }),

      onRehydrateStorage: () => {
        return (state) => {
          state?.setHasHydrated(true);
        };
      },
    },
  ),
);
