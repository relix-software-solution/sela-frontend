import type { Billboard, BillboardMedia } from "@/types/billboard";

export function getBillboardCoverImage(
  billboard?: Billboard | null,
  media?: BillboardMedia[],
) {
  const images = media ?? billboard?.media ?? [];

  const mainImage = images.find((item) => item.isMain && item.url);
  const firstImage = images.find((item) => item.url);

  return mainImage?.url || firstImage?.url || null;
}
