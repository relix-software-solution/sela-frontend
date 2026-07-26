"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  ChevronLeft,
  ChevronRight,
  Gift,
  LayoutGrid,
  PackageCheck,
  RadioTower,
  ShoppingCart,
  Table2,
  Trash2,
  X,
} from "lucide-react";

import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicBookingRequestModal } from "@/components/public/PublicBookingRequestModal";
import type { Billboard } from "@/types/billboard";
import type { Offer } from "@/types/offer";
import { usePublicBillboardsQuery } from "@/features/billboards/public-billboards.hooks";
import { usePublicOffersQuery } from "@/features/offers/offers.hooks";
import {
  PublicBillboardsFilters,
  type ExportSortOption,
  type SizeFilter,
} from "@/components/public/billboards/PublicBillboardsFilters";
import {
  formatBillboardLighting,
  formatBillboardPricingUnit,
  formatBillboardSize,
  formatBillboardTotalPrice,
  formatBillboardType,
} from "@/lib/billboard-display";
import { PublicBillboardCard } from "@/components/public/billboards/PublicBillboardCard";
import { useBillboardBookingCartStore } from "@/stores/billboard-booking-cart.store";
import { getOfferItems } from "@/lib/offer";
import { PublicBillboardsTable } from "@/components/public/billboards/PublicBillboardsTable";

const PublicBillboardsMap = dynamic(
  () =>
    import("@/components/public/PublicBillboardsMap").then(
      (mod) => mod.PublicBillboardsMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[620px] items-center justify-center rounded-[2rem] bg-[#071527] text-sm font-black text-white">
        Loading interactive map...
      </div>
    ),
  },
);

type BillboardBundleContext = {
  type: "OFFER" | "ROAD_PACKAGE";
  id: string;
  title: string;
  count: number;
};

type RoadPackageGroup = {
  id: string;
  title: string;
  billboards: Billboard[];
};

export default function PublicBillboardsPage() {
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [lightingFilter, setLightingFilter] = useState("ALL");

  const [availableFrom, setAvailableFrom] = useState("");
  const [availableTo, setAvailableTo] = useState("");

  const [priceFilter, setPriceFilter] = useState(10000);
  const [sizeFilters, setSizeFilters] = useState<SizeFilter[]>([]);

  const [selectedBillboard, setSelectedBillboard] = useState<Billboard | null>(
    null,
  );

  const [bookingCartOpen, setBookingCartOpen] = useState(false);
  const [resultsCollapsed, setResultsCollapsed] = useState(true);

  const [resultsViewMode, setResultsViewMode] = useState<"CARDS" | "TABLE">(
    "CARDS",
  );

  const [exportSortBy, setExportSortBy] =
    useState<ExportSortOption>("PRICE_ASC");

  const {
    selectedBillboards,
    selectedBillboardIds,
    selectedBundle,
    toggleBillboard,
    addBillboardsAsBundle,
    removeBillboard,
    clearCart,
  } = useBillboardBookingCartStore();

  const hasAvailabilityRange = Boolean(availableFrom && availableTo);

  const billboardsQuery = usePublicBillboardsQuery({
    page: 1,
    limit: 100,
    search,
    city: cityFilter,
    type: typeFilter,
    availableFrom: hasAvailabilityRange
      ? toStartOfDayISOString(availableFrom)
      : undefined,
    availableTo: hasAvailabilityRange
      ? toEndOfDayISOString(availableTo)
      : undefined,
  });

  const offersQuery = usePublicOffersQuery({
    page: 1,
    limit: 100,
    activeOnly: true,
  });

  const billboards: Billboard[] = billboardsQuery.data?.data ?? [];
  const offers: Offer[] = offersQuery.data?.data ?? [];

  const approvedBillboards = useMemo<Billboard[]>(() => {
    return billboards.filter(
      (billboard: Billboard) => billboard.status === "APPROVED",
    );
  }, [billboards]);

  const approvedOffers = useMemo<Offer[]>(() => {
    return offers.filter((offer: Offer) => offer.status === "APPROVED");
  }, [offers]);

  const offerByBillboardId = useMemo(() => {
    const map = new Map<string, Offer>();

    approvedOffers.forEach((offer: Offer) => {
      getOfferItems(offer).forEach((item) => {
        if (item.billboardId) {
          map.set(item.billboardId, offer);
        }
      });
    });

    return map;
  }, [approvedOffers]);

  const roadPackageGroupsById = useMemo(() => {
    const map = new Map<string, RoadPackageGroup>();

    approvedBillboards.forEach((billboard: Billboard) => {
      if (!billboard.roadPackageId) return;

      const current = map.get(billboard.roadPackageId);

      if (current) {
        const exists = current.billboards.some(
          (item) => item.id === billboard.id,
        );

        if (!exists) {
          current.billboards.push(billboard);
        }

        return;
      }

      map.set(billboard.roadPackageId, {
        id: billboard.roadPackageId,
        title: "Road package",
        billboards: [billboard],
      });
    });

    return map;
  }, [approvedBillboards]);

  const roadPackageGroupByBillboardId = useMemo(() => {
    const map = new Map<string, RoadPackageGroup>();

    roadPackageGroupsById.forEach((group) => {
      group.billboards.forEach((billboard) => {
        map.set(billboard.id, group);
      });
    });

    return map;
  }, [roadPackageGroupsById]);

  function getBillboardBundleContext(
    billboardId: string,
  ): BillboardBundleContext | null {
    const offer = offerByBillboardId.get(billboardId);

    if (offer) {
      return {
        type: "OFFER",
        id: offer.id,
        title: offer.title,
        count: getOfferItems(offer).length,
      };
    }

    const roadPackageGroup = roadPackageGroupByBillboardId.get(billboardId);

    if (roadPackageGroup) {
      return {
        type: "ROAD_PACKAGE",
        id: roadPackageGroup.id,
        title: roadPackageGroup.title,
        count: roadPackageGroup.billboards.length,
      };
    }

    return null;
  }

  function getOfferBillboards(offer: Offer) {
    return getOfferItems(offer)
      .map((item) => item.billboard)
      .filter(Boolean) as Billboard[];
  }

  const cityOptions = useMemo(() => {
    const cities = Array.from(
      new Set(
        approvedBillboards
          .map((billboard) => billboard.city?.trim())
          .filter(Boolean),
      ),
    ) as string[];

    return [
      {
        label: "All Cities",
        value: "ALL",
      },
      ...cities.map((city) => ({
        label: city,
        value: city,
      })),
    ];
  }, [approvedBillboards]);

  const maxPrice = useMemo(() => {
    const prices = approvedBillboards
      .map((billboard) => Number(billboard.localPrice ?? billboard.price ?? 0))
      .filter((price) => Number.isFinite(price) && price > 0);

    if (prices.length === 0) return 10000;

    return Math.max(...prices);
  }, [approvedBillboards]);

  useEffect(() => {
    setPriceFilter(maxPrice);
  }, [maxPrice]);

  function toggleSizeFilter(size: SizeFilter) {
    setSizeFilters((current) =>
      current.includes(size)
        ? current.filter((item) => item !== size)
        : [...current, size],
    );
  }

  function resetFilters() {
    setSearch("");
    setCityFilter("ALL");
    setTypeFilter("ALL");
    setLightingFilter("ALL");
    setAvailableFrom("");
    setAvailableTo("");
    setPriceFilter(maxPrice);
    setSizeFilters([]);
    setSelectedBillboard(null);
    clearCart();
    setBookingCartOpen(false);
  }

  function handleAvailableFromChange(value: string) {
    setAvailableFrom(value);
    clearCart();
    setBookingCartOpen(false);
  }

  function handleAvailableToChange(value: string) {
    setAvailableTo(value);
    clearCart();
    setBookingCartOpen(false);
  }

  function isBillboardSelected(billboardId: string) {
    return selectedBillboardIds.includes(billboardId);
  }

  function toggleBillboardSelection(billboard: Billboard) {
    if (!availableFrom || !availableTo) {
      setSelectedBillboard(billboard);
      return;
    }

    const offer = offerByBillboardId.get(billboard.id);

    if (offer) {
      const offerBillboards = getOfferBillboards(offer);

      if (offerBillboards.length > 0) {
        addBillboardsAsBundle({
          billboards: offerBillboards,
          bundle: {
            type: "OFFER",
            id: offer.id,
            title: offer.title,
            billboardIds: offerBillboards.map((item) => item.id),
          },
        });

        setBookingCartOpen(true);
        return;
      }
    }

    const roadPackageGroup = roadPackageGroupByBillboardId.get(billboard.id);

    if (roadPackageGroup) {
      const packageBillboards = roadPackageGroup.billboards;

      if (packageBillboards.length > 0) {
        addBillboardsAsBundle({
          billboards: packageBillboards,
          bundle: {
            type: "ROAD_PACKAGE",
            id: roadPackageGroup.id,
            title: roadPackageGroup.title,
            billboardIds: packageBillboards.map((item) => item.id),
          },
        });

        setBookingCartOpen(true);
        return;
      }
    }

    toggleBillboard(billboard);
  }

  function removeSelectedBillboard(billboardId: string) {
    if (selectedBundle) return;

    removeBillboard(billboardId);
  }

  function clearSelectedBillboards() {
    clearCart();
    setBookingCartOpen(false);
  }

  function openBookingCart() {
    if (selectedBillboards.length === 0) return;

    setBookingCartOpen(true);
  }

  const filteredBillboards = useMemo(() => {
    return approvedBillboards.filter((billboard) => {
      const price = Number(billboard.localPrice ?? billboard.price ?? 0);
      const billboardSize = getBillboardSizeCategory(billboard);

      const matchesLighting =
        lightingFilter === "ALL" ||
        (lightingFilter === "YES" && Boolean(billboard.hasLighting)) ||
        (lightingFilter === "NO" && !billboard.hasLighting);

      const matchesPrice =
        !price || !Number.isFinite(price) || price <= priceFilter;

      const matchesSize =
        sizeFilters.length === 0 ||
        (billboardSize !== null && sizeFilters.includes(billboardSize));

      return matchesLighting && matchesPrice && matchesSize;
    });
  }, [approvedBillboards, lightingFilter, priceFilter, sizeFilters]);

  useEffect(() => {
    if (!selectedBillboard) return;

    const stillVisible = filteredBillboards.some(
      (billboard) => billboard.id === selectedBillboard.id,
    );

    if (!stillVisible) {
      setSelectedBillboard(null);
    }
  }, [filteredBillboards, selectedBillboard]);

  useEffect(() => {
    if (selectedBillboards.length === 0) return;

    if (selectedBundle) return;

    const visibleIds = new Set(filteredBillboards.map((item) => item.id));

    selectedBillboards.forEach((item) => {
      if (!visibleIds.has(item.id)) {
        removeBillboard(item.id);
      }
    });
  }, [filteredBillboards, selectedBillboards, selectedBundle, removeBillboard]);

  useEffect(() => {
    if (selectedBillboards.length === 0) {
      setBookingCartOpen(false);
    }
  }, [selectedBillboards.length]);

  const canAddToRequest = Boolean(availableFrom && availableTo);

  function getBillboardNumericPrice(billboard: Billboard) {
    const price = Number(billboard.localPrice ?? billboard.price ?? 0);

    return Number.isFinite(price) ? price : 0;
  }

  function sortBillboardsForExport(
    items: Billboard[],
    sortBy: ExportSortOption,
  ) {
    const list = [...items];

    list.sort((a, b) => {
      if (sortBy === "PRICE_ASC") {
        return getBillboardNumericPrice(a) - getBillboardNumericPrice(b);
      }

      if (sortBy === "PRICE_DESC") {
        return getBillboardNumericPrice(b) - getBillboardNumericPrice(a);
      }

      if (sortBy === "CITY") {
        const cityA = `${a.city ?? ""} ${a.province ?? ""}`.trim();
        const cityB = `${b.city ?? ""} ${b.province ?? ""}`.trim();

        return cityA.localeCompare(cityB);
      }

      if (sortBy === "TYPE") {
        return formatBillboardType(a).localeCompare(formatBillboardType(b));
      }

      return 0;
    });

    return list;
  }

  function downloadFilteredBillboardsExcel(sortBy: ExportSortOption) {
    const sortedBillboards = sortBillboardsForExport(
      filteredBillboards,
      sortBy,
    );

    const rows = sortedBillboards.map((billboard, index) => {
      const bundleContext = getBillboardBundleContext(billboard.id);

      return {
        "#": index + 1,
        Title: billboard.title || "",
        City: billboard.city || "",
        Province: billboard.province || "",
        Type: formatBillboardType(billboard),
        Size: formatBillboardSize(billboard),
        Lighting: formatBillboardLighting(billboard),
        Price: formatBillboardTotalPrice(billboard),
        "Price Unit": formatBillboardPricingUnit(billboard),
        "Numeric Price": getBillboardNumericPrice(billboard),
        Bundle: bundleContext
          ? bundleContext.type === "OFFER"
            ? `Offer - ${bundleContext.title}`
            : `Package - ${bundleContext.title}`
          : "",
        "Bundle Items": bundleContext?.count ?? "",
        Status: "Available",
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);

    worksheet["!cols"] = [
      { wch: 6 },
      { wch: 30 },
      { wch: 18 },
      { wch: 18 },
      { wch: 16 },
      { wch: 16 },
      { wch: 16 },
      { wch: 18 },
      { wch: 14 },
      { wch: 14 },
      { wch: 30 },
      { wch: 14 },
      { wch: 14 },
    ];

    worksheet["!autofilter"] = {
      ref: worksheet["!ref"] || "A1:M1",
    };

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Filtered Billboards");

    const today = new Date().toISOString().slice(0, 10);

    XLSX.writeFile(workbook, `filtered-billboards-${today}.xlsx`);
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#F3F7FC]">
      <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#F7F9FD_0%,#EEF3FA_46%,#F8FAFD_100%)]" />
        <div className="absolute -left-32 -top-16 h-[560px] w-[560px] rounded-full bg-[#F5A623]/24 blur-[90px]" />
        <div className="absolute right-[-180px] top-[-80px] h-[680px] w-[680px] rounded-full bg-[#2D4F7F]/24 blur-[110px]" />
        <div className="absolute bottom-[-260px] left-[28%] h-[700px] w-[700px] rounded-full bg-[#122B4E]/18 blur-[120px]" />
        <div className="absolute left-1/2 top-[26%] h-[520px] w-[920px] -translate-x-1/2 rounded-full bg-white/65 blur-[85px]" />

        <div
          className="absolute inset-0 opacity-[0.32]"
          style={{
            backgroundImage: `
              radial-gradient(circle at 18% 18%, rgba(245,166,35,0.22) 0, transparent 26%),
              radial-gradient(circle at 82% 14%, rgba(45,79,127,0.18) 0, transparent 28%),
              radial-gradient(circle at 72% 78%, rgba(18,43,78,0.12) 0, transparent 30%)
            `,
          }}
        />

        <div
          className="absolute inset-0 opacity-[0.42]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(18,43,78,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(18,43,78,0.045) 1px, transparent 1px)",
            backgroundSize: "46px 46px",
          }}
        />

        <div
          className="absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage:
              "linear-gradient(115deg, transparent 0%, rgba(255,255,255,0.9) 18%, transparent 36%, transparent 62%, rgba(255,255,255,0.55) 78%, transparent 100%)",
          }}
        />

        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(18,43,78,0.18) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      <PublicNavbar />

      <PublicBookingRequestModal
        open={bookingCartOpen}
        onClose={() => setBookingCartOpen(false)}
        billboards={selectedBillboards}
        availableFrom={availableFrom}
        availableTo={availableTo}
        onRemoveBillboard={removeSelectedBillboard}
        onSuccess={clearSelectedBillboards}
      />

      <section className="relative z-10 px-4 pb-4 pt-20 sm:pt-28">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <h1 className="mt-1 text-4xl font-black tracking-tight text-[#071527] sm:text-[2.8rem]">
                Discover billboards
              </h1>

              <p className="mt-1 text-base font-medium text-[#6D829D]">
                Explore approved billboard locations, offers, and road packages
                across the map.
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-3 rounded-2xl border border-white/70 bg-white/80 px-4 py-3 shadow-lg shadow-[#071527]/6 backdrop-blur-2xl">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
                <RadioTower className="h-5 w-5" />
              </div>

              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#6D829D]">
                  Available inventory
                </p>

                <p className="text-lg font-black text-[#071527]">
                  {filteredBillboards.length} billboards
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 px-4 pb-10">
        <div
          className={`mx-auto grid max-w-7xl gap-4 xl:h-[calc(100vh-245px)] ${
            resultsCollapsed
              ? "xl:grid-cols-[300px_minmax(0,1fr)]"
              : "xl:grid-cols-[300px_minmax(0,1fr)_320px]"
          }`}
        >
          <div className="order-2 min-h-0 xl:order-1">
            <div className="sela-scrollbar h-full min-h-0 overflow-y-auto pr-1">
              <PublicBillboardsFilters
                search={search}
                onSearchChange={setSearch}
                cityFilter={cityFilter}
                onCityFilterChange={setCityFilter}
                cityOptions={cityOptions}
                typeFilter={typeFilter}
                onTypeFilterChange={setTypeFilter}
                lightingFilter={lightingFilter}
                onLightingFilterChange={setLightingFilter}
                availableFrom={availableFrom}
                onAvailableFromChange={handleAvailableFromChange}
                availableTo={availableTo}
                onAvailableToChange={handleAvailableToChange}
                maxPrice={maxPrice}
                priceFilter={priceFilter}
                onPriceFilterChange={setPriceFilter}
                sizeFilters={sizeFilters}
                onToggleSizeFilter={toggleSizeFilter}
                onResetFilters={resetFilters}
                total={filteredBillboards.length}
                totalBeforeFilters={approvedBillboards.length}
                exportSortBy={exportSortBy}
                onExportSortByChange={setExportSortBy}
                onExportExcel={() =>
                  downloadFilteredBillboardsExcel(exportSortBy)
                }
                exportDisabled={filteredBillboards.length === 0}
              />
            </div>
          </div>

          <div className="relative order-1 min-h-[620px] xl:order-2 xl:min-h-0">
            <PublicBillboardsMap
              billboards={filteredBillboards}
              selectedBillboard={selectedBillboard}
              resultsCollapsed={resultsCollapsed}
              selectedBillboardIds={selectedBillboardIds}
              canAddToRequest={canAddToRequest}
              bookingLockedByBundle={Boolean(selectedBundle)}
              getBillboardBundleContext={getBillboardBundleContext}
              onToggleBookingSelection={toggleBillboardSelection}
              onViewBillboard={(billboard) => {
                setSelectedBillboard(billboard);
              }}
            />

            {resultsCollapsed && (
              <button
                type="button"
                onClick={() => setResultsCollapsed(false)}
                className="absolute right-4 top-1/2 z-[450] flex -translate-y-1/2 items-center justify-center gap-2 rounded-full border border-white/70 bg-white/95 px-5 py-3 text-sm font-black text-[#122B4E] shadow-xl shadow-[#071527]/15 backdrop-blur-2xl transition hover:-translate-y-[52%] hover:bg-white"
              >
                <ChevronLeft className="h-4 w-4" />
                Show results
              </button>
            )}
          </div>

          {!resultsCollapsed && (
            <aside className="order-3 flex min-h-0 flex-col">
              <div className="shrink-0 rounded-[1.7rem] border border-white/70 bg-white/80 p-4 shadow-xl shadow-[#071527]/8 backdrop-blur-2xl">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-[#F5A623]">
                      Results
                    </p>

                    <h2 className="mt-1 text-[1.65rem] font-black leading-tight text-[#071527]">
                      Available locations
                    </h2>

                    <p className="mt-1 text-sm font-semibold text-[#6D829D]">
                      Select an item to focus it on the map.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setResultsCollapsed(true)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#122B4E] shadow-sm transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:bg-[#F5A623]/10"
                    aria-label="Collapse results"
                    title="Collapse results"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-[#F3F7FC] p-1">
                  <button
                    type="button"
                    onClick={() => setResultsViewMode("CARDS")}
                    className={`flex h-10 items-center justify-center gap-2 rounded-xl text-xs font-black transition ${
                      resultsViewMode === "CARDS"
                        ? "bg-white text-[#071527] shadow-sm"
                        : "text-[#6D829D] hover:text-[#122B4E]"
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                    Cards
                  </button>

                  <button
                    type="button"
                    onClick={() => setResultsViewMode("TABLE")}
                    className={`flex h-10 items-center justify-center gap-2 rounded-xl text-xs font-black transition ${
                      resultsViewMode === "TABLE"
                        ? "bg-white text-[#071527] shadow-sm"
                        : "text-[#6D829D] hover:text-[#122B4E]"
                    }`}
                  >
                    <Table2 className="h-4 w-4" />
                    Table
                  </button>
                </div>
              </div>

              <div className="sela-scrollbar mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
                {resultsViewMode === "CARDS" && (
                  <div className="space-y-4">
                    {filteredBillboards.map((billboard) => {
                      const bundleContext = getBillboardBundleContext(
                        billboard.id,
                      );

                      return (
                        <PublicBillboardCard
                          key={billboard.id}
                          billboard={billboard}
                          active={selectedBillboard?.id === billboard.id}
                          selectedForBooking={isBillboardSelected(billboard.id)}
                          canAddToRequest={canAddToRequest}
                          bundleContext={bundleContext}
                          bookingLockedByBundle={Boolean(selectedBundle)}
                          onToggleBookingSelection={toggleBillboardSelection}
                          onSelect={(item) => {
                            setSelectedBillboard(item);
                          }}
                          onOpenDetails={(item) => {
                            setSelectedBillboard(item);
                          }}
                        />
                      );
                    })}
                  </div>
                )}

                {resultsViewMode === "TABLE" && (
                  <PublicBillboardsTable
                    billboards={filteredBillboards}
                    selectedBillboardId={selectedBillboard?.id}
                    selectedBillboardIds={selectedBillboardIds}
                    canAddToRequest={canAddToRequest}
                    bookingLockedByBundle={Boolean(selectedBundle)}
                    getBillboardBundleContext={getBillboardBundleContext}
                    onSelect={(item) => {
                      setSelectedBillboard(item);
                    }}
                    onToggleBookingSelection={toggleBillboardSelection}
                  />
                )}

                {!billboardsQuery.isLoading &&
                  filteredBillboards.length === 0 && (
                    <div className="rounded-[2rem] border border-dashed border-slate-200 bg-white/80 p-8 text-center shadow-sm">
                      <RadioTower className="mx-auto h-10 w-10 text-[#F5A623]" />

                      <h3 className="mt-4 text-xl font-black text-[#071527]">
                        No billboards found
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-[#6D829D]">
                        Try changing your filters or availability dates.
                      </p>
                    </div>
                  )}
              </div>
            </aside>
          )}
        </div>
      </section>

      {selectedBillboards.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-[700] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-[1.5rem] border border-white/70 bg-white/95 p-3 shadow-2xl shadow-[#071527]/18 backdrop-blur-2xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={openBookingCart}
              className="flex min-w-0 items-center gap-3 text-left"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/20">
                {selectedBundle?.type === "OFFER" ? (
                  <Gift className="h-5 w-5" />
                ) : selectedBundle?.type === "ROAD_PACKAGE" ? (
                  <PackageCheck className="h-5 w-5" />
                ) : (
                  <ShoppingCart className="h-5 w-5" />
                )}
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-black text-[#071527]">
                  {selectedBundle
                    ? selectedBundle.title
                    : `${selectedBillboards.length} billboard${
                        selectedBillboards.length === 1 ? "" : "s"
                      } selected`}
                </p>

                <p className="mt-0.5 truncate text-xs font-semibold text-[#6D829D]">
                  {selectedBundle
                    ? `Full ${
                        selectedBundle.type === "OFFER"
                          ? "offer"
                          : "road package"
                      } selected · ${selectedBillboards.length} billboards`
                    : "Send them in one booking request."}
                </p>
              </div>
            </button>

            <div className="grid grid-cols-[1fr_auto] gap-2 sm:flex sm:items-center">
              <button
                type="button"
                onClick={openBookingCart}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#F5A623] px-5 text-sm font-black text-[#071527] shadow-lg shadow-[#F5A623]/20 transition hover:-translate-y-0.5 hover:bg-[#ffb432]"
              >
                Continue request
              </button>

              <button
                type="button"
                onClick={clearSelectedBillboards}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-red-100 bg-red-50 text-red-500 transition hover:bg-red-100"
                aria-label="Clear selected billboards"
                title="Clear selected billboards"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {selectedBundle && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl bg-[#F5A623]/10 px-3 py-2 text-xs font-bold text-[#122B4E]">
              <PackageCheck className="h-3.5 w-3.5" />
              This selection is locked. The full bundle will be booked together.
            </div>
          )}

          {!canAddToRequest && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl bg-[#F5A623]/10 px-3 py-2 text-xs font-bold text-[#122B4E]">
              <X className="h-3.5 w-3.5" />
              Select availability dates before adding more billboards.
            </div>
          )}
        </div>
      )}

      <PublicFooter />
    </main>
  );
}

function toStartOfDayISOString(value: string) {
  if (!value) return undefined;

  const date = new Date(`${value}T00:00:00.000`);

  if (Number.isNaN(date.getTime())) return undefined;

  return date.toISOString();
}

function toEndOfDayISOString(value: string) {
  if (!value) return undefined;

  const date = new Date(`${value}T23:59:59.999`);

  if (Number.isNaN(date.getTime())) return undefined;

  return date.toISOString();
}

function getBillboardSizeCategory(billboard: Billboard): SizeFilter | null {
  const width = Number(billboard.width ?? 0);
  const height = Number(billboard.height ?? 0);

  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    return null;
  }

  if (width <= 0 || height <= 0) {
    return null;
  }

  const largestSide = Math.max(width, height);

  if (largestSide <= 6) {
    return "SMALL";
  }

  if (largestSide <= 12) {
    return "MEDIUM";
  }

  return "LARGE";
}
