import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  InstallerAssignment,
  ListInstallerAssignmentsParams,
  UploadInstallerEvidencePayload,
} from "@/types/booking";

function normalizePaginatedAssignments(
  data: PaginatedResponse<InstallerAssignment> | InstallerAssignment[],
  params: ListInstallerAssignmentsParams = {},
): PaginatedResponse<InstallerAssignment> {
  if (Array.isArray(data)) {
    return {
      data,
      meta: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        total: data.length,
        totalPages: 1,
      },
    };
  }

  return data;
}

export async function listInstallerAssignments(
  params: ListInstallerAssignmentsParams = {},
) {
  const response = await api.get<
    | PaginatedResponse<InstallerAssignment>
    | InstallerAssignment[]
    | { data: PaginatedResponse<InstallerAssignment> | InstallerAssignment[] }
  >("/installer/assignments", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      ...(params.status ? { status: params.status } : {}),
    },
  });

  const data = unwrapApiData<
    PaginatedResponse<InstallerAssignment> | InstallerAssignment[]
  >(response);

  return normalizePaginatedAssignments(data, params);
}

export async function getInstallerAssignment(assignmentId: string) {
  const response = await api.get<
    InstallerAssignment | { data: InstallerAssignment }
  >(`/installer/assignments/${assignmentId}`);

  return unwrapApiData<InstallerAssignment>(response);
}

export async function startInstallerAssignment(assignmentId: string) {
  const response = await api.patch<
    InstallerAssignment | { data: InstallerAssignment }
  >(`/installer/assignments/${assignmentId}/start`);

  return unwrapApiData<InstallerAssignment>(response);
}

export async function uploadInstallerAssignmentEvidence({
  assignmentId,
  files,
  notes,
}: UploadInstallerEvidencePayload) {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append("files", file);
  });

  if (notes?.trim()) {
    formData.append("notes", notes.trim());
  }

  const response = await api.post<
    InstallerAssignment | { data: InstallerAssignment }
  >(`/installer/assignments/${assignmentId}/evidence/upload`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return unwrapApiData<InstallerAssignment>(response);
}
