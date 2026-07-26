"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { toast } from "sonner";

import { getApiErrorMessage } from "@/lib/axios";

import { getUserServiceTypes } from "@/lib/company-service-access";

import { PortalAccessError } from "@/lib/auth-errors";

import { getCompany } from "@/features/companies/companies.api";

import { useAuthStore } from "@/stores/auth.store";

import { useCustomerAuthStore } from "@/stores/customer-auth.store";

import type { User } from "@/types/user";

import {
  getMe,
  getMeWithAccessToken,
  login,
  logoutRequest,
  registerCustomer,
} from "./auth.api";

import type {
  LoginPayload,
  RegisterCustomerPayload,
  StaffPortal,
} from "./auth.types";

export function usePortalLoginMutation(portal: StaffPortal) {
  const setAuth = useAuthStore((state) => state.setAuth);

  const logout = useAuthStore((state) => state.logout);

  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const authData = await login(payload);

      let resolvedUser = authData.user ?? null;

      if (!resolvedUser) {
        resolvedUser = await getMeWithAccessToken(authData.accessToken);
      }

      assertPortalUser(portal, resolvedUser);

      setAuth({
        accessToken: authData.accessToken,

        refreshToken: authData.refreshToken,

        user: resolvedUser,
      });

      if (resolvedUser.role === "COMPANY_ADMIN") {
        resolvedUser = await ensureCompanyServiceTypes(resolvedUser);

        assertPortalUser(portal, resolvedUser);

        setAuth({
          accessToken: authData.accessToken,

          refreshToken: authData.refreshToken,

          user: resolvedUser,
        });
      }

      return {
        ...authData,
        user: resolvedUser,
      };
    },

    onSuccess: (_, variables) => {
      toast.success(
        portal === "ADMIN"
          ? "Administration access verified"
          : `Welcome back, ${variables.email}`,
      );
    },

    onError: () => {
      logout();
    },
  });
}

/**
 * Compatibility hook for the old LoginForm.
 * The old /login route now redirects to
 * /company/login.
 */
export function useLoginMutation() {
  return usePortalLoginMutation("COMPANY");
}

export async function ensureCompanyServiceTypes(user: User): Promise<User> {
  if (user.role !== "COMPANY_ADMIN" || getUserServiceTypes(user).length > 0) {
    return user;
  }

  let resolvedUser = user;

  try {
    const profile = await getMe();

    if (getUserServiceTypes(profile).length > 0) {
      return profile;
    }

    resolvedUser = {
      ...profile,

      company: profile.company ?? user.company ?? null,
    };
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("Could not refresh user profile.", error);
    }
  }

  const companyId = resolvedUser.company?.id || resolvedUser.companyId;

  if (companyId) {
    try {
      const company = await getCompany(companyId);

      if (company.serviceTypes?.length) {
        return {
          ...resolvedUser,

          companyId: resolvedUser.companyId ?? company.id,

          company: {
            id: resolvedUser.company?.id ?? company.id,

            name: resolvedUser.company?.name ?? company.name,

            status: company.status,

            serviceTypes: company.serviceTypes,

            serviceSubscriptions: company.serviceSubscriptions,
          },

          companyServiceTypes: company.serviceTypes,

          serviceSubscriptions: company.serviceSubscriptions,
        };
      }
    } catch (error) {
      if (process.env.NODE_ENV === "development") {
        console.warn("Could not load company services.", error);
      }
    }
  }

  return resolvedUser;
}

/**
 * Compatibility only.
 * /customer/register should redirect to
 * /customer/login?mode=register.
 */
export function useRegisterCustomerMutation() {
  const setCustomerAuth = useCustomerAuthStore(
    (state) => state.setCustomerAuth,
  );

  return useMutation({
    mutationFn: async (payload: RegisterCustomerPayload) => {
      const data = await registerCustomer(payload);

      const user = data.user ?? (await getMeWithAccessToken(data.accessToken));

      if (user.role !== "CUSTOMER") {
        throw new PortalAccessError(
          "This account cannot use the client portal.",
        );
      }

      if (!data.refreshToken) {
        throw new PortalAccessError(
          "The server did not return a valid session.",
        );
      }

      return {
        ...data,
        user,
        refreshToken: data.refreshToken,
      };
    },

    onSuccess: (data) => {
      setCustomerAuth({
        user: data.user,

        accessToken: data.accessToken,

        refreshToken: data.refreshToken,
      });

      toast.success("Account created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useMeQuery() {
  const accessToken = useAuthStore((state) => state.accessToken);

  const setUser = useAuthStore((state) => state.setUser);

  return useQuery({
    queryKey: ["auth", "me"],

    queryFn: async () => {
      const user = await getMe();

      setUser(user);

      return user;
    },

    enabled: Boolean(accessToken),

    retry: false,
  });
}

export function useLogoutMutation() {
  const logout = useAuthStore((state) => state.logout);

  return useMutation({
    mutationFn: logoutRequest,

    onSuccess: () => {
      toast.success("Logged out successfully");
    },

    onSettled: () => {
      logout();
    },
  });
}

function assertPortalUser(portal: StaffPortal, user: User) {
  assertUserIsActive(user);

  if (portal === "ADMIN") {
    if (user.role !== "SUPER_ADMIN") {
      throw new PortalAccessError(
        "This account is not authorized for the administration portal.",
      );
    }

    return;
  }

  if (user.role !== "COMPANY_ADMIN" && user.role !== "INSTALLER") {
    throw new PortalAccessError("Use the client portal for client accounts.");
  }

  if (user.role === "COMPANY_ADMIN") {
    const companyId = user.companyId || user.company?.id;

    if (!companyId) {
      throw new PortalAccessError("This account is not linked to a company.");
    }

    assertCompanyIsActive(user);
  }
}

function assertUserIsActive(user: User) {
  if (!user.status) {
    return;
  }

  const status = user.status.toUpperCase();

  if (status !== "ACTIVE") {
    throw new PortalAccessError(
      "This account is currently unavailable. Contact SELA administration.",
    );
  }
}

function assertCompanyIsActive(user: User) {
  const status = user.company?.status;

  if (!status) {
    return;
  }

  if (status.toUpperCase() !== "ACTIVE") {
    throw new PortalAccessError(
      "Your company account is currently unavailable.",
    );
  }
}
