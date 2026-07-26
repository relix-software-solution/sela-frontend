"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/axios";
import type {
  CreateCompanyPayload,
  CreateCompanyWithAdminPayload,
  ListCompaniesParams,
  UpdateCompanyPayload,
  UpdateCompanyServicesPayload,
  UpdateCompanyLogoPayload,
} from "@/types/company";
import {
  createCompany,
  createCompanyWithAdmin,
  deleteCompany,
  getCompany,
  listCompanies,
  updateCompany,
  updateCompanyServices,
  uploadCompanyLogo,
  updateCompanyLogoUrl,
} from "./companies.api";

export const companiesQueryKeys = {
  all: ["companies"] as const,
  lists: () => [...companiesQueryKeys.all, "list"] as const,
  list: (params: ListCompaniesParams) =>
    [...companiesQueryKeys.lists(), params] as const,
  details: () => [...companiesQueryKeys.all, "detail"] as const,
  detail: (companyId: string) =>
    [...companiesQueryKeys.details(), companyId] as const,
};

export function useCompaniesQuery(params: ListCompaniesParams = {}) {
  return useQuery({
    queryKey: companiesQueryKeys.list(params),
    queryFn: () => listCompanies(params),
  });
}

export function useCompanyQuery(companyId: string) {
  return useQuery({
    queryKey: companiesQueryKeys.detail(companyId),
    queryFn: () => getCompany(companyId),
    enabled: Boolean(companyId),
  });
}

export function useCreateCompanyWithAdminMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCompanyWithAdminPayload) =>
      createCompanyWithAdmin(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: companiesQueryKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: ["users"],
      });

      toast.success("Company and admin created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useCreateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCompanyPayload) => createCompany(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: companiesQueryKeys.all,
      });

      toast.success("Company created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdateCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      companyId,
      payload,
    }: {
      companyId: string;
      payload: UpdateCompanyPayload;
    }) => updateCompany(companyId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: companiesQueryKeys.all,
      });

      toast.success("Company updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdateCompanyServicesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      companyId,
      payload,
    }: {
      companyId: string;
      payload: UpdateCompanyServicesPayload;
    }) => updateCompanyServices(companyId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: companiesQueryKeys.all,
      });

      toast.success("Company services updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeleteCompanyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (companyId: string) => deleteCompany(companyId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: companiesQueryKeys.all,
      });

      toast.success("Company deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUploadCompanyLogoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ companyId, file }: { companyId: string; file: File }) =>
      uploadCompanyLogo(companyId, file),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: companiesQueryKeys.all,
      });

      toast.success("Company logo uploaded successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdateCompanyLogoUrlMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      companyId,
      payload,
    }: {
      companyId: string;
      payload: UpdateCompanyLogoPayload;
    }) => updateCompanyLogoUrl(companyId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: companiesQueryKeys.all,
      });

      toast.success("Company logo updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
