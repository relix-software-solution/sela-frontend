"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { getApiErrorMessage } from "@/lib/axios";
import type {
  CreateExhibitionBoothPayload,
  CreateExhibitionBoothsBulkPayload,
  CreateExhibitionBoothSetupOptionPayload,
  CreateExhibitionMultipartPayload,
  CreateExhibitionPayload,
  CreateExhibitionSectorPayload,
  DeleteExhibitionBoothsBulkPayload,
  ListExhibitionBoothsParams,
  ListExhibitionsParams,
  ListExhibitionSectorsParams,
  UpdateExhibitionBoothPayload,
  UpdateExhibitionBoothsBulkPayload,
  UpdateExhibitionBoothSetupOptionPayload,
  UpdateExhibitionMapFilesPayload,
  UpdateExhibitionMultipartPayload,
  UpdateExhibitionPayload,
  UpdateExhibitionSectorPayload,
} from "@/types/exhibition";
import {
  confirmPartnerExhibitionMap,
  createPartnerExhibition,
  createPartnerExhibitionBooth,
  createPartnerExhibitionBoothsBulk,
  createPartnerExhibitionBoothSetupOption,
  createPartnerExhibitionSector,
  deletePartnerExhibition,
  deletePartnerExhibitionBooth,
  deletePartnerExhibitionBoothsBulk,
  deletePartnerExhibitionBoothSetupOption,
  deletePartnerExhibitionSector,
  getPartnerExhibition,
  getPartnerExhibitionSector,
  listPartnerExhibitionBooths,
  listPartnerExhibitionBoothSetupOptions,
  listPartnerExhibitions,
  listPartnerExhibitionSectors,
  submitPartnerExhibition,
  updatePartnerExhibition,
  updatePartnerExhibitionBooth,
  updatePartnerExhibitionBoothsBulk,
  updatePartnerExhibitionBoothSetupOption,
  updatePartnerExhibitionMapFiles,
  updatePartnerExhibitionSector,
  uploadPartnerExhibitionBoothSetupOptionImage,
  uploadPartnerExhibitionMapFiles,
} from "./partner-exhibitions.api";

export const partnerExhibitionsQueryKeys = {
  all: ["partner-exhibitions"] as const,

  lists: () => [...partnerExhibitionsQueryKeys.all, "list"] as const,
  list: (params: ListExhibitionsParams) =>
    [...partnerExhibitionsQueryKeys.lists(), params] as const,

  details: () => [...partnerExhibitionsQueryKeys.all, "detail"] as const,
  detail: (exhibitionId: string) =>
    [...partnerExhibitionsQueryKeys.details(), exhibitionId] as const,

  sectors: () => [...partnerExhibitionsQueryKeys.all, "sectors"] as const,
  sectorList: (
    exhibitionId: string,
    params: ListExhibitionSectorsParams = {},
  ) =>
    [...partnerExhibitionsQueryKeys.sectors(), exhibitionId, params] as const,
  sectorDetail: (exhibitionId: string, sectorId: string) =>
    [
      ...partnerExhibitionsQueryKeys.sectors(),
      exhibitionId,
      "detail",
      sectorId,
    ] as const,

  booths: () => [...partnerExhibitionsQueryKeys.all, "booths"] as const,
  boothList: (exhibitionId: string, params: ListExhibitionBoothsParams = {}) =>
    [...partnerExhibitionsQueryKeys.booths(), exhibitionId, params] as const,

  setupOptions: () =>
    [...partnerExhibitionsQueryKeys.all, "booth-setup-options"] as const,
  setupOptionsList: (exhibitionId: string, boothId: string) =>
    [
      ...partnerExhibitionsQueryKeys.setupOptions(),
      exhibitionId,
      boothId,
    ] as const,
};

function invalidateExhibitionQueries(
  queryClient: QueryClient,
  exhibitionId?: string,
) {
  queryClient.invalidateQueries({
    queryKey: partnerExhibitionsQueryKeys.all,
  });

  if (exhibitionId) {
    queryClient.invalidateQueries({
      queryKey: partnerExhibitionsQueryKeys.detail(exhibitionId),
    });

    queryClient.invalidateQueries({
      queryKey: partnerExhibitionsQueryKeys.sectors(),
    });

    queryClient.invalidateQueries({
      queryKey: partnerExhibitionsQueryKeys.booths(),
    });
  }
}

function invalidateSetupOptionQueries(
  queryClient: QueryClient,
  exhibitionId: string,
  boothId: string,
) {
  queryClient.invalidateQueries({
    queryKey: partnerExhibitionsQueryKeys.setupOptionsList(
      exhibitionId,
      boothId,
    ),
  });

  queryClient.invalidateQueries({
    queryKey: partnerExhibitionsQueryKeys.detail(exhibitionId),
  });

  queryClient.invalidateQueries({
    queryKey: partnerExhibitionsQueryKeys.booths(),
  });
}

export function usePartnerExhibitionsQuery(params: ListExhibitionsParams = {}) {
  return useQuery({
    queryKey: partnerExhibitionsQueryKeys.list(params),
    queryFn: () => listPartnerExhibitions(params),
  });
}

export function usePartnerExhibitionQuery(exhibitionId: string) {
  return useQuery({
    queryKey: partnerExhibitionsQueryKeys.detail(exhibitionId),
    queryFn: () => getPartnerExhibition(exhibitionId),
    enabled: Boolean(exhibitionId),
  });
}

/* -------------------- Sectors -------------------- */

export function usePartnerExhibitionSectorsQuery(
  exhibitionId: string,
  params: ListExhibitionSectorsParams = {},
) {
  return useQuery({
    queryKey: partnerExhibitionsQueryKeys.sectorList(exhibitionId, params),
    queryFn: () => listPartnerExhibitionSectors(exhibitionId, params),
    enabled: Boolean(exhibitionId),
  });
}

export function usePartnerExhibitionSectorQuery({
  exhibitionId,
  sectorId,
}: {
  exhibitionId: string;
  sectorId: string;
}) {
  return useQuery({
    queryKey: partnerExhibitionsQueryKeys.sectorDetail(exhibitionId, sectorId),
    queryFn: () => getPartnerExhibitionSector({ exhibitionId, sectorId }),
    enabled: Boolean(exhibitionId && sectorId),
  });
}

export function useCreatePartnerExhibitionSectorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      payload,
    }: {
      exhibitionId: string;
      payload: CreateExhibitionSectorPayload;
    }) => createPartnerExhibitionSector({ exhibitionId, payload }),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Sector created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdatePartnerExhibitionSectorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      sectorId,
      payload,
    }: {
      exhibitionId: string;
      sectorId: string;
      payload: UpdateExhibitionSectorPayload;
    }) => updatePartnerExhibitionSector({ exhibitionId, sectorId, payload }),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Sector updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeletePartnerExhibitionSectorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      sectorId,
    }: {
      exhibitionId: string;
      sectorId: string;
    }) => deletePartnerExhibitionSector({ exhibitionId, sectorId }),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Sector deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

/* -------------------- Exhibitions -------------------- */

export function usePartnerExhibitionBoothsQuery(
  exhibitionId: string,
  params: ListExhibitionBoothsParams = {},
) {
  return useQuery({
    queryKey: partnerExhibitionsQueryKeys.boothList(exhibitionId, params),
    queryFn: () => listPartnerExhibitionBooths(exhibitionId, params),
    enabled: Boolean(exhibitionId),
    retry: false,
  });
}

export function useCreatePartnerExhibitionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      payload: CreateExhibitionPayload | CreateExhibitionMultipartPayload,
    ) => createPartnerExhibition(payload),

    onSuccess: () => {
      invalidateExhibitionQueries(queryClient);
      toast.success("Exhibition created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdatePartnerExhibitionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      payload,
    }: {
      exhibitionId: string;
      payload: UpdateExhibitionPayload | UpdateExhibitionMultipartPayload;
    }) => updatePartnerExhibition(exhibitionId, payload),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Exhibition updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeletePartnerExhibitionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (exhibitionId: string) => deletePartnerExhibition(exhibitionId),

    onSuccess: () => {
      invalidateExhibitionQueries(queryClient);
      toast.success("Exhibition deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdatePartnerExhibitionMapFilesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      payload,
    }: {
      exhibitionId: string;
      payload: UpdateExhibitionMapFilesPayload;
    }) => updatePartnerExhibitionMapFiles(exhibitionId, payload),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Map files updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUploadPartnerExhibitionMapFilesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      mapImage,
      mapPdf,
    }: {
      exhibitionId: string;
      mapImage?: File | null;
      mapPdf?: File | null;
    }) => uploadPartnerExhibitionMapFiles({ exhibitionId, mapImage, mapPdf }),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Map file uploaded successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

/* -------------------- Booths -------------------- */

export function useCreatePartnerExhibitionBoothMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      payload,
    }: {
      exhibitionId: string;
      payload: CreateExhibitionBoothPayload;
    }) => createPartnerExhibitionBooth(exhibitionId, payload),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Booth created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useCreatePartnerExhibitionBoothsBulkMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      payload,
    }: {
      exhibitionId: string;
      payload: CreateExhibitionBoothsBulkPayload;
    }) => createPartnerExhibitionBoothsBulk(exhibitionId, payload),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Booths created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdatePartnerExhibitionBoothMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      boothId,
      payload,
    }: {
      exhibitionId: string;
      boothId: string;
      payload: UpdateExhibitionBoothPayload;
    }) =>
      updatePartnerExhibitionBooth({
        exhibitionId,
        boothId,
        payload,
      }),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Booth updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdatePartnerExhibitionBoothsBulkMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      payload,
    }: {
      exhibitionId: string;
      payload: UpdateExhibitionBoothsBulkPayload;
    }) => updatePartnerExhibitionBoothsBulk(exhibitionId, payload),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Booths updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeletePartnerExhibitionBoothMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      boothId,
    }: {
      exhibitionId: string;
      boothId: string;
    }) => deletePartnerExhibitionBooth({ exhibitionId, boothId }),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Booth deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeletePartnerExhibitionBoothsBulkMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      payload,
    }: {
      exhibitionId: string;
      payload: DeleteExhibitionBoothsBulkPayload;
    }) => deletePartnerExhibitionBoothsBulk(exhibitionId, payload),

    onSuccess: (_data, variables) => {
      invalidateExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Booths deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

/* -------------------- Booth setup options -------------------- */

export function usePartnerExhibitionBoothSetupOptionsQuery({
  exhibitionId,
  boothId,
}: {
  exhibitionId: string;
  boothId?: string | null;
}) {
  const safeBoothId = boothId || "";

  return useQuery({
    queryKey: partnerExhibitionsQueryKeys.setupOptionsList(
      exhibitionId,
      safeBoothId,
    ),
    queryFn: () =>
      listPartnerExhibitionBoothSetupOptions({
        exhibitionId,
        boothId: safeBoothId,
      }),
    enabled: Boolean(exhibitionId && boothId),
    retry: false,
  });
}

export function useCreatePartnerExhibitionBoothSetupOptionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      boothId,
      payload,
    }: {
      exhibitionId: string;
      boothId: string;
      payload: CreateExhibitionBoothSetupOptionPayload;
    }) =>
      createPartnerExhibitionBoothSetupOption({
        exhibitionId,
        boothId,
        payload,
      }),

    onSuccess: (_data, variables) => {
      invalidateSetupOptionQueries(
        queryClient,
        variables.exhibitionId,
        variables.boothId,
      );
      toast.success("Setup option created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdatePartnerExhibitionBoothSetupOptionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      boothId,
      setupOptionId,
      payload,
    }: {
      exhibitionId: string;
      boothId: string;
      setupOptionId: string;
      payload: UpdateExhibitionBoothSetupOptionPayload;
    }) =>
      updatePartnerExhibitionBoothSetupOption({
        exhibitionId,
        boothId,
        setupOptionId,
        payload,
      }),

    onSuccess: (_data, variables) => {
      invalidateSetupOptionQueries(
        queryClient,
        variables.exhibitionId,
        variables.boothId,
      );
      toast.success("Setup option updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeletePartnerExhibitionBoothSetupOptionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      boothId,
      setupOptionId,
    }: {
      exhibitionId: string;
      boothId: string;
      setupOptionId: string;
    }) =>
      deletePartnerExhibitionBoothSetupOption({
        exhibitionId,
        boothId,
        setupOptionId,
      }),

    onSuccess: (_data, variables) => {
      invalidateSetupOptionQueries(
        queryClient,
        variables.exhibitionId,
        variables.boothId,
      );
      toast.success("Setup option deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUploadPartnerExhibitionBoothSetupOptionImageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      boothId,
      setupOptionId,
      image,
    }: {
      exhibitionId: string;
      boothId: string;
      setupOptionId: string;
      image: File;
    }) =>
      uploadPartnerExhibitionBoothSetupOptionImage({
        exhibitionId,
        boothId,
        setupOptionId,
        image,
      }),

    onSuccess: (_data, variables) => {
      invalidateSetupOptionQueries(
        queryClient,
        variables.exhibitionId,
        variables.boothId,
      );
      toast.success("Setup option image uploaded successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

/* -------------------- Workflow -------------------- */

export function useConfirmPartnerExhibitionMapMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (exhibitionId: string) =>
      confirmPartnerExhibitionMap(exhibitionId),

    onSuccess: (_data, exhibitionId) => {
      invalidateExhibitionQueries(queryClient, exhibitionId);
      toast.success("Map confirmed successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useSubmitPartnerExhibitionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (exhibitionId: string) => submitPartnerExhibition(exhibitionId),

    onSuccess: (_data, exhibitionId) => {
      invalidateExhibitionQueries(queryClient, exhibitionId);
      toast.success("Exhibition submitted for approval");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
