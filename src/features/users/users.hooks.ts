"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/axios";
import type {
  ChangeUserPasswordPayload,
  CreateCompanyAdminPayload,
  CreateCustomerPayload,
  ListUsersParams,
  UpdateUserPayload,
} from "@/types/user";
import {
  changeUserPassword,
  createCompanyAdmin,
  createCustomer,
  deleteUser,
  getUser,
  listUsers,
  updateUser,
} from "./users.api";

export const usersQueryKeys = {
  all: ["users"] as const,
  lists: () => [...usersQueryKeys.all, "list"] as const,
  list: (params: ListUsersParams) =>
    [...usersQueryKeys.lists(), params] as const,
  details: () => [...usersQueryKeys.all, "detail"] as const,
  detail: (userId: string) => [...usersQueryKeys.details(), userId] as const,
};

export function useUsersQuery(params: ListUsersParams = {}) {
  return useQuery({
    queryKey: usersQueryKeys.list(params),
    queryFn: () => listUsers(params),
  });
}

export function useUserQuery(userId: string) {
  return useQuery({
    queryKey: usersQueryKeys.detail(userId),
    queryFn: () => getUser(userId),
    enabled: Boolean(userId),
  });
}

export function useCreateCustomerMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCustomerPayload) => createCustomer(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: usersQueryKeys.all });

      toast.success("Customer created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useCreateCompanyAdminMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCompanyAdminPayload) =>
      createCompanyAdmin(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: usersQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["companies"] });

      toast.success("Company admin created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: UpdateUserPayload;
    }) => updateUser(userId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: usersQueryKeys.all });
      toast.success("User updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useChangeUserPasswordMutation() {
  return useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: ChangeUserPasswordPayload;
    }) => changeUserPassword(userId, payload),

    onSuccess: () => {
      toast.success("Password changed successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => deleteUser(userId),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: usersQueryKeys.all });
      toast.success("User deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
