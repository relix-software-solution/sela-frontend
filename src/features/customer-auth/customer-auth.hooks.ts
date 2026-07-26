"use client";

import { useMutation } from "@tanstack/react-query";

import { toast } from "sonner";

import { PortalAccessError } from "@/lib/auth-errors";

import { customerApi } from "@/lib/customer-api";

import { useCustomerAuthStore } from "@/stores/customer-auth.store";

import {
  loginCustomer,
  registerCustomer,
  type CustomerLoginPayload,
  type CustomerRegisterPayload,
} from "./customer-auth.api";

export function useCustomerLoginMutation() {
  const setCustomerAuth = useCustomerAuthStore(
    (state) => state.setCustomerAuth,
  );

  return useMutation({
    mutationFn: async (payload: CustomerLoginPayload) => {
      const data = await loginCustomer(payload);

      assertCustomerAccount(data.user);

      if (!data.refreshToken) {
        throw new PortalAccessError(
          "The server did not return a valid session.",
        );
      }

      return data;
    },

    onSuccess: (data) => {
      setCustomerAuth({
        user: data.user,

        accessToken: data.accessToken,

        refreshToken: data.refreshToken,
      });

      toast.success("Welcome back");
    },
  });
}

export function useCustomerRegisterMutation() {
  const setCustomerAuth = useCustomerAuthStore(
    (state) => state.setCustomerAuth,
  );

  return useMutation({
    mutationFn: async (payload: CustomerRegisterPayload) => {
      const data = await registerCustomer(payload);

      assertCustomerAccount(data.user);

      if (!data.refreshToken) {
        throw new PortalAccessError(
          "The server did not return a valid session.",
        );
      }

      return data;
    },

    onSuccess: (data) => {
      setCustomerAuth({
        user: data.user,

        accessToken: data.accessToken,

        refreshToken: data.refreshToken,
      });

      toast.success("Account created successfully");
    },
  });
}

export function useCustomerLogoutMutation() {
  const logoutCustomer = useCustomerAuthStore((state) => state.logoutCustomer);

  return useMutation({
    mutationFn: async () => {
      try {
        await customerApi.post("/auth/logout");
      } catch {
        // Local logout must still happen.
      }
    },

    onSettled: () => {
      logoutCustomer();
    },
  });
}

function assertCustomerAccount(user: { role?: string; status?: string }) {
  if (user.role !== "CUSTOMER") {
    throw new PortalAccessError("This account belongs to another SELA portal.");
  }

  if (user.status && user.status.toUpperCase() !== "ACTIVE") {
    throw new PortalAccessError(
      "This client account is currently unavailable.",
    );
  }
}
