"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { User } from "@/types/user";

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;

  user: User | null;
  role: User["role"] | null;

  isAuthenticated: boolean;
  hasHydrated: boolean;

  setHasHydrated: (value: boolean) => void;

  setAuth: (payload: {
    accessToken: string;
    refreshToken?: string | null;
    user?: User | null;
  }) => void;

  setUser: (user: User | null) => void;

  setTokens: (payload: {
    accessToken: string;
    refreshToken?: string | null;
  }) => void;

  logout: () => void;
};

if (typeof window !== "undefined") {
  window.localStorage.removeItem("sela-auth-storage");
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,

      user: null,
      role: null,

      isAuthenticated: false,
      hasHydrated: false,

      setHasHydrated: (value) => {
        set({
          hasHydrated: value,
        });
      },

      setAuth: ({ accessToken, refreshToken, user }) => {
        const resolvedUser = user ?? get().user;

        set({
          accessToken,
          refreshToken: refreshToken ?? get().refreshToken,
          user: resolvedUser,
          role: resolvedUser?.role ?? null,
          isAuthenticated: Boolean(accessToken),
        });
      },

      setUser: (user) => {
        set({
          user,
          role: user?.role ?? null,
          isAuthenticated: Boolean(get().accessToken && user),
        });
      },

      setTokens: ({ accessToken, refreshToken }) => {
        set({
          accessToken,
          refreshToken: refreshToken ?? get().refreshToken,
          isAuthenticated: Boolean(accessToken),
        });
      },

      logout: () => {
        set({
          accessToken: null,
          refreshToken: null,

          user: null,
          role: null,

          isAuthenticated: false,
        });
      },
    }),

    {
      name: "sela-auth-storage-v2",

      storage: createJSONStorage(() => sessionStorage),

      partialize: (state) => ({
        accessToken: state.accessToken,

        refreshToken: state.refreshToken,

        user: state.user,
        role: state.role,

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
