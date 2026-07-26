"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getApiErrorMessage } from "@/lib/axios";
import type {
  ListInstallerAssignmentsParams,
  UploadInstallerEvidencePayload,
} from "@/types/booking";
import {
  getInstallerAssignment,
  listInstallerAssignments,
  startInstallerAssignment,
  uploadInstallerAssignmentEvidence,
} from "./installer-assignments.api";

export const installerAssignmentsQueryKeys = {
  all: ["installer-assignments"] as const,
  lists: () => [...installerAssignmentsQueryKeys.all, "list"] as const,
  list: (params: ListInstallerAssignmentsParams) =>
    [...installerAssignmentsQueryKeys.lists(), params] as const,
  details: () => [...installerAssignmentsQueryKeys.all, "detail"] as const,
  detail: (assignmentId: string) =>
    [...installerAssignmentsQueryKeys.details(), assignmentId] as const,
};

export function useInstallerAssignmentsQuery(
  params: ListInstallerAssignmentsParams = {},
) {
  return useQuery({
    queryKey: installerAssignmentsQueryKeys.list(params),
    queryFn: () => listInstallerAssignments(params),
  });
}

export function useInstallerAssignmentQuery(assignmentId: string) {
  return useQuery({
    queryKey: installerAssignmentsQueryKeys.detail(assignmentId),
    queryFn: () => getInstallerAssignment(assignmentId),
    enabled: Boolean(assignmentId),
  });
}

export function useStartInstallerAssignmentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (assignmentId: string) =>
      startInstallerAssignment(assignmentId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: installerAssignmentsQueryKeys.all,
      });

      toast.success("Work started successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUploadInstallerEvidenceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UploadInstallerEvidencePayload) =>
      uploadInstallerAssignmentEvidence(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: installerAssignmentsQueryKeys.all,
      });

      toast.success("Evidence uploaded successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
