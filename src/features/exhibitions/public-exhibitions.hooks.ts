"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getPublicExhibition,
  listPublicExhibitions,
  type ListPublicExhibitionsParams,
} from "./public-exhibitions.api";

export const publicExhibitionsQueryKeys = {
  all: ["public-exhibitions"] as const,
  lists: () => [...publicExhibitionsQueryKeys.all, "list"] as const,
  list: (params: ListPublicExhibitionsParams) =>
    [...publicExhibitionsQueryKeys.lists(), params] as const,
  details: () => [...publicExhibitionsQueryKeys.all, "detail"] as const,
  detail: (slug: string) =>
    [...publicExhibitionsQueryKeys.details(), slug] as const,
};

export function usePublicExhibitionsQuery(
  params: ListPublicExhibitionsParams = {},
) {
  return useQuery({
    queryKey: publicExhibitionsQueryKeys.list(params),
    queryFn: () => listPublicExhibitions(params),
  });
}

export function usePublicExhibitionQuery(slug?: string | null) {
  return useQuery({
    queryKey: publicExhibitionsQueryKeys.detail(slug || ""),
    queryFn: () => getPublicExhibition(slug as string),
    enabled: Boolean(slug),
  });
}
