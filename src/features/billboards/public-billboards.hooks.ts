"use client";

import { useQuery } from "@tanstack/react-query";
import type { ListPublicBillboardsParams } from "./public-billboards.api";
import {
  listPublicBillboards,
  getPublicBillboardById,
} from "./public-billboards.api";

export const publicBillboardsQueryKeys = {
  all: ["public-billboards"] as const,
  lists: () => [...publicBillboardsQueryKeys.all, "list"] as const,
  list: (params: ListPublicBillboardsParams) =>
    [...publicBillboardsQueryKeys.lists(), params] as const,
};

export function usePublicBillboardsQuery(
  params: ListPublicBillboardsParams = {},
) {
  return useQuery({
    queryKey: publicBillboardsQueryKeys.list(params),
    queryFn: () => listPublicBillboards(params),
  });
}

export function usePublicBillboardDetailsQuery(billboardId: string) {
  return useQuery({
    queryKey: [...publicBillboardsQueryKeys.all, "detail", billboardId],
    queryFn: () => getPublicBillboardById(billboardId),
    enabled: Boolean(billboardId),
  });
}
