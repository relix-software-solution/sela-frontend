import type { Billboard } from "@/types/billboard";

type BillboardWithRoadPackage = Billboard & {
  roadPackageId?: string | null;
  road_package_id?: string | null;
  packageId?: string | null;
  package_id?: string | null;

  roadPackageTitle?: string | null;
  road_package_title?: string | null;
  packageTitle?: string | null;
  package_title?: string | null;

  roadPackage?: {
    id?: string | null;
    title?: string | null;
  } | null;

  road_package?: {
    id?: string | null;
    title?: string | null;
  } | null;

  package?: {
    id?: string | null;
    title?: string | null;
  } | null;

  order?: number | null;
  routeOrder?: number | null;
  route_order?: number | null;
};

export type BillboardInventoryItem =
  | {
      kind: "single";
      id: string;
      billboard: Billboard;
    }
  | {
      kind: "roadPackage";
      id: string;
      title: string;
      billboards: Billboard[];
      representative: Billboard;
    };

function getExplicitRoadPackageId(billboard: Billboard) {
  const source = billboard as BillboardWithRoadPackage;

  return (
    source.roadPackageId ||
    source.road_package_id ||
    source.packageId ||
    source.package_id ||
    source.roadPackage?.id ||
    source.road_package?.id ||
    source.package?.id ||
    null
  );
}

function getRoadPackageTitle(billboard: Billboard, fallbackTitle: string) {
  const source = billboard as BillboardWithRoadPackage;

  return (
    source.roadPackageTitle ||
    source.road_package_title ||
    source.packageTitle ||
    source.package_title ||
    source.roadPackage?.title ||
    source.road_package?.title ||
    source.package?.title ||
    fallbackTitle
  );
}

function getNumberedTitleBase(title?: string | null) {
  if (!title) return null;

  const match = title.match(/^(.*?)(?:\s*[-–—]\s*)\d+\s*$/);

  if (!match?.[1]) return null;

  return match[1].trim();
}

function getTitleOrder(title?: string | null) {
  if (!title) return 0;

  const match = title.match(/(?:\s*[-–—]\s*)(\d+)\s*$/);

  return match?.[1] ? Number(match[1]) : 0;
}

function getFallbackGroupKey(billboard: Billboard) {
  const titleBase = getNumberedTitleBase(billboard.title);

  if (!titleBase) return null;

  return [
    "title-pattern",
    titleBase.toLowerCase(),
    billboard.type || "",
    billboard.city || "",
    billboard.province || "",
    billboard.country || "",
  ].join(":");
}

function getGroupKey(billboard: Billboard) {
  const explicitId = getExplicitRoadPackageId(billboard);

  if (explicitId) {
    return `road-package:${explicitId}`;
  }

  return getFallbackGroupKey(billboard);
}

function sortBillboardsInsidePackage(a: Billboard, b: Billboard) {
  const sourceA = a as BillboardWithRoadPackage;
  const sourceB = b as BillboardWithRoadPackage;

  const orderA =
    sourceA.order ??
    sourceA.routeOrder ??
    sourceA.route_order ??
    getTitleOrder(a.title);

  const orderB =
    sourceB.order ??
    sourceB.routeOrder ??
    sourceB.route_order ??
    getTitleOrder(b.title);

  return Number(orderA || 0) - Number(orderB || 0);
}

export function groupBillboardsForInventory(
  billboards: Billboard[],
): BillboardInventoryItem[] {
  const groups = new Map<string, Billboard[]>();
  const singles: Billboard[] = [];

  for (const billboard of billboards) {
    const key = getGroupKey(billboard);

    if (!key) {
      singles.push(billboard);
      continue;
    }

    const current = groups.get(key) ?? [];
    current.push(billboard);
    groups.set(key, current);
  }

  const result: BillboardInventoryItem[] = [];

  for (const billboard of singles) {
    result.push({
      kind: "single",
      id: billboard.id,
      billboard,
    });
  }

  for (const [key, groupBillboards] of groups.entries()) {
    if (groupBillboards.length <= 1) {
      result.push({
        kind: "single",
        id: groupBillboards[0].id,
        billboard: groupBillboards[0],
      });
      continue;
    }

    const sorted = [...groupBillboards].sort(sortBillboardsInsidePackage);
    const representative = sorted[0];
    const titleBase =
      getNumberedTitleBase(representative.title) ||
      representative.title ||
      "Road package";

    result.push({
      kind: "roadPackage",
      id: key,
      title: getRoadPackageTitle(representative, titleBase),
      billboards: sorted,
      representative,
    });
  }

  return result.sort((a, b) => {
    const aTitle = a.kind === "roadPackage" ? a.title : a.billboard.title || "";
    const bTitle = b.kind === "roadPackage" ? b.title : b.billboard.title || "";

    return aTitle.localeCompare(bTitle);
  });
}

export function getInventoryItemBillboards(item: BillboardInventoryItem) {
  return item.kind === "roadPackage" ? item.billboards : [item.billboard];
}

export function inventoryItemMatchesSearch(
  item: BillboardInventoryItem,
  search: string,
) {
  const value = search.trim().toLowerCase();

  if (!value) return true;

  const billboards = getInventoryItemBillboards(item);

  const text = billboards
    .map((billboard) =>
      [
        billboard.title,
        billboard.city,
        billboard.province,
        billboard.country,
        billboard.status,
        billboard.type,
      ]
        .filter(Boolean)
        .join(" "),
    )
    .join(" ")
    .toLowerCase();

  const itemTitle =
    item.kind === "roadPackage"
      ? item.title.toLowerCase()
      : item.billboard.title?.toLowerCase() || "";

  return text.includes(value) || itemTitle.includes(value);
}
