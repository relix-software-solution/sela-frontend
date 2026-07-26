"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useCustomerAuthStore } from "@/stores/customer-auth.store";
import { useBillboardBookingCartStore } from "@/stores/billboard-booking-cart.store";
import {
  ArrowLeft,
  CalendarCheck,
  Check,
  Gift,
  ImageIcon,
  Loader2,
  MapPin,
  PackageCheck,
  Plus,
  RadioTower,
  Route,
  Ruler,
  ShoppingCart,
  Trash2,
  Wallet,
  Zap,
  Percent,
} from "lucide-react";

import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicBookingRequestModal } from "@/components/public/PublicBookingRequestModal";
import { PublicBillboardAvailabilityCalendar } from "@/components/public/billboards/PublicBillboardAvailabilityCalendar";
import {
  usePublicBillboardDetailsQuery,
  usePublicBillboardsQuery,
} from "@/features/billboards/public-billboards.hooks";
import { usePublicOffersQuery } from "@/features/offers/offers.hooks";
import { getBillboardCoverImage } from "@/lib/billboard";
import { getOfferItems } from "@/lib/offer";
import {
  formatBillboardDirection,
  formatBillboardLighting,
  formatBillboardPricingUnit,
  formatBillboardSize,
  formatBillboardTax,
  formatBillboardTotalPrice,
  formatBillboardType,
} from "@/lib/billboard-display";
import type { Billboard } from "@/types/billboard";
import type { Offer } from "@/types/offer";

const PublicBillboardLocationMap = dynamic(
  () =>
    import("@/components/public/billboards/PublicBillboardLocationMap").then(
      (mod) => mod.PublicBillboardLocationMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[300px] items-center justify-center rounded-[1.25rem] bg-[#071527] text-sm font-black text-white">
        Loading map...
      </div>
    ),
  },
);

type PublicPricingBillboard = Billboard & {
  localFlexPrice?: number | string | null;
  internationalFlexPrice?: number | string | null;
  localStandardAddedValue?: number | string | null;
  internationalStandardAddedValue?: number | string | null;
};

type BillboardWithOptionalPeriods = PublicPricingBillboard & {
  unavailablePeriods?: Array<{
    startDate: string;
    endDate: string;
    reason?: string | null;
  }>;
};

type RoadPackageGroup = {
  id: string;
  title: string;
  billboards: PublicPricingBillboard[];
};

type BundleContext = {
  type: "OFFER" | "ROAD_PACKAGE";
  id: string;
  title: string;
  count: number;
};

type PrintedBookingSubtype = "FLEX" | "Reflected";

export default function PublicBillboardDetailsPage() {
  const params = useParams<{ billboardId: string }>();
  const billboardId = params.billboardId;

  const billboardQuery = usePublicBillboardDetailsQuery(billboardId);

  const detailsBillboard = billboardQuery.data as
    | BillboardWithOptionalPeriods
    | undefined;

  const allBillboardsQuery = usePublicBillboardsQuery({
    page: 1,
    limit: 100,
    roadPackageId: detailsBillboard?.roadPackageId || undefined,
  });

  const offersQuery = usePublicOffersQuery({
    page: 1,
    limit: 100,
    activeOnly: true,
  });

  const [mainImageIndex, setMainImageIndex] = useState(0);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedPrintedSubtype, setSelectedPrintedSubtype] =
    useState<PrintedBookingSubtype>("FLEX");

  const isAuthenticated = useCustomerAuthStore(
    (state) => state.isAuthenticated,
  );

  const {
    selectedBillboards,
    selectedBillboardIds,
    selectedBundle,
    toggleBillboard,
    addBillboardsAsBundle,
    removeBillboard,
    clearCart,
  } = useBillboardBookingCartStore();

  const billboard = detailsBillboard;

  const allBillboards: PublicPricingBillboard[] =
    allBillboardsQuery.data?.data ?? [];
  const offers: Offer[] = offersQuery.data?.data ?? [];

  const isPrintedBillboard = billboard?.type === "PRINTED";

  useEffect(() => {
    setSelectedPrintedSubtype("FLEX");
  }, [billboard?.id]);

  const approvedBillboards = useMemo<PublicPricingBillboard[]>(() => {
    const list = [...allBillboards];

    if (billboard && !list.some((item) => item.id === billboard.id)) {
      list.push(billboard);
    }

    return list.filter(
      (item, index, array) =>
        item.status === "APPROVED" &&
        array.findIndex((innerItem) => innerItem.id === item.id) === index,
    );
  }, [allBillboards, billboard]);

  const approvedOffers = useMemo<Offer[]>(() => {
    return offers.filter((offer) => offer.status === "APPROVED");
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

    approvedBillboards.forEach((item: PublicPricingBillboard) => {
      if (!item.roadPackageId) return;

      const current = map.get(item.roadPackageId);

      if (current) {
        const exists = current.billboards.some(
          (billboardItem) => billboardItem.id === item.id,
        );

        if (!exists) {
          current.billboards.push(item);
        }

        return;
      }

      map.set(item.roadPackageId, {
        id: item.roadPackageId,
        title: "Road package",
        billboards: [item],
      });
    });

    return map;
  }, [approvedBillboards]);

  const roadPackageGroupByBillboardId = useMemo(() => {
    const map = new Map<string, RoadPackageGroup>();

    roadPackageGroupsById.forEach((group) => {
      group.billboards.forEach((item) => {
        map.set(item.id, group);
      });
    });

    return map;
  }, [roadPackageGroupsById]);

  const bundleContext = useMemo<BundleContext | null>(() => {
    if (!billboard) return null;

    const offer = offerByBillboardId.get(billboard.id);

    if (offer) {
      return {
        type: "OFFER",
        id: offer.id,
        title: offer.title,
        count: getOfferItems(offer).length,
      };
    }

    const roadPackageGroup = roadPackageGroupByBillboardId.get(billboard.id);

    if (roadPackageGroup) {
      return {
        type: "ROAD_PACKAGE",
        id: roadPackageGroup.id,
        title: roadPackageGroup.title,
        count: roadPackageGroup.billboards.length,
      };
    }

    if (billboard.roadPackageId) {
      return {
        type: "ROAD_PACKAGE",
        id: billboard.roadPackageId,
        title: "Road package",
        count: 0,
      };
    }

    return null;
  }, [billboard, offerByBillboardId, roadPackageGroupByBillboardId]);

  const currentRoadPackageGroup = useMemo(() => {
    if (!billboard?.roadPackageId) return null;

    return roadPackageGroupsById.get(billboard.roadPackageId) ?? null;
  }, [billboard?.roadPackageId, roadPackageGroupsById]);

  const isRoadPackageDataLoading = Boolean(
    billboard?.roadPackageId &&
    (allBillboardsQuery.isLoading || allBillboardsQuery.isFetching),
  );

  const isBundleDataLoading = Boolean(
    bundleContext?.type === "ROAD_PACKAGE" &&
    (isRoadPackageDataLoading || bundleContext.count === 0),
  );

  useEffect(() => {
    if (!selectedBundle) return;
    if (selectedBundle.type !== "ROAD_PACKAGE") return;
    if (!currentRoadPackageGroup) return;
    if (currentRoadPackageGroup.id !== selectedBundle.id) return;
    if (currentRoadPackageGroup.billboards.length <= 1) return;

    const currentIds = selectedBillboardIds.slice().sort().join(",");
    const nextIds = currentRoadPackageGroup.billboards
      .map((item) => item.id)
      .sort()
      .join(",");

    if (currentIds === nextIds) return;

    addBillboardsAsBundle({
      billboards: currentRoadPackageGroup.billboards.map((item) =>
        prepareBillboardForBooking(item, selectedPrintedSubtype),
      ),
      bundle: {
        type: "ROAD_PACKAGE",
        id: currentRoadPackageGroup.id,
        title: currentRoadPackageGroup.title,
        billboardIds: currentRoadPackageGroup.billboards.map((item) => item.id),
      },
    });
  }, [
    addBillboardsAsBundle,
    currentRoadPackageGroup,
    selectedBillboardIds,
    selectedBundle,
    selectedPrintedSubtype,
  ]);

  const media = billboard?.media ?? [];

  const galleryImages = useMemo(() => {
    if (!billboard) return [];

    if (media.length > 0) return media;

    const cover = getBillboardCoverImage(billboard);

    return cover
      ? [
          {
            id: "cover",
            url: cover,
            type: "IMAGE",
          },
        ]
      : [];
  }, [billboard, media]);

  const currentImage = galleryImages[mainImageIndex]?.url;

  const selectedForBooking = billboard
    ? selectedBillboardIds.includes(billboard.id)
    : false;

  const displayBillboard = useMemo(() => {
    if (!billboard) return null;

    return prepareBillboardForBooking(billboard, selectedPrintedSubtype);
  }, [billboard, selectedPrintedSubtype]);

  const printedLocalFlexPrice = billboard
    ? getPrintedLocalFlexPrice(billboard)
    : 0;

  const printedInternationalFlexPrice = billboard
    ? getPrintedInternationalFlexPrice(billboard)
    : 0;

  const printedLocalStandardPrice = billboard
    ? getPrintedLocalStandardPrice(billboard)
    : 0;

  const printedInternationalStandardPrice = billboard
    ? getPrintedInternationalStandardPrice(billboard)
    : 0;

  function getOfferBillboards(offer: Offer) {
    return getOfferItems(offer)
      .map((item) => item.billboard)
      .filter(Boolean) as PublicPricingBillboard[];
  }

  function handleToggleCart() {
    if (!billboard) return;

    const offer = offerByBillboardId.get(billboard.id);

    if (offer) {
      const offerBillboards = getOfferBillboards(offer);

      if (offerBillboards.length > 0) {
        addBillboardsAsBundle({
          billboards: offerBillboards.map((item) =>
            prepareBillboardForBooking(item, selectedPrintedSubtype),
          ),
          bundle: {
            type: "OFFER",
            id: offer.id,
            title: offer.title,
            billboardIds: offerBillboards.map((item) => item.id),
          },
        });

        return;
      }
    }

    if (billboard.roadPackageId) {
      if (isBundleDataLoading) return;

      const roadPackageGroup =
        roadPackageGroupsById.get(billboard.roadPackageId) ??
        roadPackageGroupByBillboardId.get(billboard.id);

      if (roadPackageGroup) {
        const packageBillboards = roadPackageGroup.billboards;

        if (packageBillboards.length > 0) {
          addBillboardsAsBundle({
            billboards: packageBillboards.map((item) =>
              prepareBillboardForBooking(item, selectedPrintedSubtype),
            ),
            bundle: {
              type: "ROAD_PACKAGE",
              id: roadPackageGroup.id,
              title: roadPackageGroup.title,
              billboardIds: packageBillboards.map((item) => item.id),
            },
          });

          return;
        }
      }

      return;
    }

    toggleBillboard(
      prepareBillboardForBooking(billboard, selectedPrintedSubtype),
    );
  }

  function handleRemoveBillboardFromCart(itemId: string) {
    if (selectedBundle) return;

    removeBillboard(itemId);
  }

  function handleBookingSuccess() {
    clearCart();
    setBookingOpen(false);
  }

  const addButtonLabel = isBundleDataLoading
    ? "Loading full package..."
    : bundleContext
      ? bundleContext.type === "OFFER"
        ? `Add full offer (${bundleContext.count})`
        : `Add full road package (${bundleContext.count})`
      : "Add to request";

  const selectedBadgeLabel = selectedBundle
    ? selectedBundle.type === "OFFER"
      ? "Full offer selected"
      : "Full road package selected"
    : "Added to request";

  return (
    <main className="min-h-screen overflow-hidden bg-[#F6F8FB]">
      <PublicNavbar />

      <PublicBookingRequestModal
        open={bookingOpen}
        billboard={
          selectedBillboards.length > 0 ? null : (displayBillboard ?? null)
        }
        billboards={selectedBillboards}
        onClose={() => setBookingOpen(false)}
        onRemoveBillboard={handleRemoveBillboardFromCart}
        onSuccess={handleBookingSuccess}
      />

      <section className="px-4 pb-16 pt-28 sm:pt-32">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/billboards"
              className="inline-flex h-10 w-fit items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-black text-[#122B4E] shadow-sm transition hover:border-[#F5A623]/60 hover:bg-[#FFF8EA]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>

            {selectedBillboards.length > 0 && (
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#F5A623]/30 bg-[#FFF8EA] px-4 py-2 text-sm font-black text-[#122B4E] shadow-sm">
                {selectedBundle?.type === "OFFER" ? (
                  <Gift className="h-4 w-4 text-[#F5A623]" />
                ) : selectedBundle?.type === "ROAD_PACKAGE" ? (
                  <PackageCheck className="h-4 w-4 text-[#F5A623]" />
                ) : (
                  <ShoppingCart className="h-4 w-4 text-[#F5A623]" />
                )}

                {selectedBundle
                  ? `${selectedBundle.title} · ${selectedBillboards.length} billboards`
                  : `${selectedBillboards.length} billboard${
                      selectedBillboards.length === 1 ? "" : "s"
                    } in request`}
              </div>
            )}
          </div>

          {billboardQuery.isLoading && (
            <div className="mt-5 flex min-h-[460px] items-center justify-center rounded-[1.4rem] border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-3 rounded-[1rem] bg-[#F8FAFC] px-5 py-4">
                <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />

                <p className="text-sm font-black text-[#122B4E]">
                  Loading billboard...
                </p>
              </div>
            </div>
          )}

          {billboardQuery.isError && (
            <div className="mt-5 flex min-h-[460px] items-center justify-center rounded-[1.4rem] border border-red-100 bg-red-50 px-6 text-center">
              <div>
                <h1 className="text-2xl font-black text-red-600">
                  Could not load billboard
                </h1>

                <p className="mt-2 text-sm leading-6 text-red-500">
                  Please try again later.
                </p>
              </div>
            </div>
          )}

          {billboard && displayBillboard && (
            <>
              <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
                <section className="min-w-0 space-y-5">
                  <div
                    className={`overflow-hidden rounded-[1.5rem] border bg-white shadow-sm transition ${
                      selectedForBooking
                        ? "border-[#F5A623]/70 ring-4 ring-[#F5A623]/10"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="relative h-[360px] overflow-hidden bg-[#071527] sm:h-[430px]">
                      {currentImage ? (
                        <img
                          src={currentImage}
                          alt={billboard.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center text-white">
                          <ImageIcon className="h-11 w-11 opacity-90" />

                          <p className="mt-3 text-sm font-black">
                            No billboard images
                          </p>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-[#071527]/75 via-[#071527]/10 to-transparent" />

                      <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                        <span className="rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-[#122B4E] shadow-sm">
                          {formatBillboardType(displayBillboard)}
                        </span>

                        {isPrintedBillboard && (
                          <span className="rounded-full bg-[#F5A623] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-[#071527] shadow-sm">
                            {selectedPrintedSubtype}
                          </span>
                        )}

                        <span className="rounded-full bg-emerald-500 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-white shadow-sm">
                          Available
                        </span>

                        {bundleContext && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F5A623] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-[#071527] shadow-sm">
                            {bundleContext.type === "OFFER" ? (
                              <Gift className="h-3 w-3" />
                            ) : (
                              <PackageCheck className="h-3 w-3" />
                            )}
                            {bundleContext.type === "OFFER"
                              ? "Offer"
                              : "Road package"}
                          </span>
                        )}
                      </div>

                      {selectedForBooking && (
                        <div className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full bg-[#F5A623] px-3 py-1.5 text-[11px] font-black text-[#071527] shadow-lg shadow-[#071527]/20">
                          <Check className="h-3.5 w-3.5" />
                          {selectedBadgeLabel}
                        </div>
                      )}

                      <div className="absolute bottom-4 left-4 right-4">
                        <p className="flex items-center gap-2 text-sm font-bold text-white/85">
                          <MapPin className="h-4 w-4 text-[#F5A623]" />
                          {[
                            billboard.city,
                            billboard.province,
                            billboard.country,
                          ]
                            .filter(Boolean)
                            .join(", ") || "Unknown location"}
                        </p>

                        <h1 className="mt-2 max-w-3xl text-3xl font-black tracking-tight text-white sm:text-4xl">
                          {billboard.title}
                        </h1>
                      </div>
                    </div>
                  </div>

                  {galleryImages.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {galleryImages.map((item, index) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setMainImageIndex(index)}
                          className={`h-20 w-28 shrink-0 overflow-hidden rounded-[1rem] border bg-white shadow-sm transition ${
                            index === mainImageIndex
                              ? "border-[#F5A623] ring-4 ring-[#F5A623]/12"
                              : "border-slate-200 hover:border-[#F5A623]/50"
                          }`}
                        >
                          <img
                            src={item.url}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#F5A623]">
                          Details
                        </p>

                        <h2 className="mt-1 text-xl font-black text-[#071527]">
                          Billboard information
                        </h2>
                      </div>

                      <p className="text-sm font-semibold text-[#60728D]">
                        Quick overview before booking.
                      </p>
                    </div>

                    {isPrintedBillboard && (
                      <PrintedSubtypeSelector
                        selected={selectedPrintedSubtype}
                        onChange={setSelectedPrintedSubtype}
                        currency={billboard.currency || "USD"}
                        localFlexPrice={printedLocalFlexPrice}
                        internationalFlexPrice={printedInternationalFlexPrice}
                        localStandardPrice={printedLocalStandardPrice}
                        internationalStandardPrice={
                          printedInternationalStandardPrice
                        }
                      />
                    )}

                    {bundleContext && (
                      <div className="mt-4 rounded-[1.15rem] border border-[#F5A623]/30 bg-[#FFF8EA] p-4">
                        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#F5A623]">
                          {bundleContext.type === "OFFER"
                            ? "Part of offer"
                            : "Part of road package"}
                        </p>

                        <h3 className="mt-1 text-sm font-black text-[#071527]">
                          {bundleContext.title}
                        </h3>

                        <p className="mt-1 text-sm font-semibold text-[#60728D]">
                          Booking this item will select all{" "}
                          {isBundleDataLoading ? "..." : bundleContext.count}{" "}
                          billboards in the same{" "}
                          {bundleContext.type === "OFFER"
                            ? "offer"
                            : "road package"}
                          .
                        </p>
                      </div>
                    )}

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <QuickInfoCard
                        icon={<Wallet className="h-4 w-4" />}
                        label="Price"
                        value={formatBillboardTotalPrice(displayBillboard)}
                        subValue={formatBillboardPricingUnit(displayBillboard)}
                      />

                      <QuickInfoCard
                        icon={<Ruler className="h-4 w-4" />}
                        label="Size"
                        value={formatBillboardSize(displayBillboard)}
                      />

                      <QuickInfoCard
                        icon={<RadioTower className="h-4 w-4" />}
                        label="Type"
                        value={formatBillboardType(displayBillboard)}
                      />

                      <QuickInfoCard
                        icon={<CalendarCheck className="h-4 w-4" />}
                        label="Availability"
                        value="Available"
                        subValue="Check calendar"
                      />

                      <QuickInfoCard
                        icon={<Zap className="h-4 w-4" />}
                        label="Lighting"
                        value={formatBillboardLighting(displayBillboard)}
                      />

                      <QuickInfoCard
                        icon={<Route className="h-4 w-4" />}
                        label="Direction"
                        value={formatBillboardDirection(displayBillboard)}
                      />

                      <QuickInfoCard
                        icon={<Wallet className="h-4 w-4" />}
                        label="Unit"
                        value={formatBillboardPricingUnit(displayBillboard)}
                      />

                      <QuickInfoCard
                        icon={<Percent className="h-4 w-4" />}
                        label="Tax"
                        value={formatBillboardTax(displayBillboard)}
                      />
                    </div>

                    <div className="mt-4 rounded-[1.15rem] border border-slate-200 bg-[#F8FAFC] p-4">
                      <h3 className="text-sm font-black text-[#071527]">
                        Description
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-[#60728D]">
                        {billboard.description || "No description provided."}
                      </p>
                    </div>
                  </section>
                </section>

                <aside className="h-fit space-y-4 xl:sticky xl:top-28">
                  <section
                    className={`rounded-[1.5rem] border bg-white p-4 shadow-sm transition ${
                      selectedForBooking
                        ? "border-[#F5A623]/70 ring-4 ring-[#F5A623]/10"
                        : "border-slate-200"
                    }`}
                  >
                    <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#F5A623]">
                      Booking
                    </p>

                    <h2 className="mt-2 line-clamp-2 text-2xl font-black tracking-tight text-[#071527]">
                      {billboard.title}
                    </h2>

                    <p className="mt-2 flex items-center gap-2 text-sm font-bold text-[#60728D]">
                      <MapPin className="h-4 w-4 text-[#F5A623]" />
                      {[billboard.city, billboard.province, billboard.country]
                        .filter(Boolean)
                        .join(", ") || "Unknown location"}
                    </p>

                    {isPrintedBillboard && (
                      <div className="mt-4">
                        <PrintedSubtypeSelector
                          selected={selectedPrintedSubtype}
                          onChange={setSelectedPrintedSubtype}
                          currency={billboard.currency || "USD"}
                          localFlexPrice={printedLocalFlexPrice}
                          internationalFlexPrice={printedInternationalFlexPrice}
                          localStandardPrice={printedLocalStandardPrice}
                          internationalStandardPrice={
                            printedInternationalStandardPrice
                          }
                          compact
                        />
                      </div>
                    )}

                    {bundleContext && (
                      <div className="mt-4 rounded-[1.15rem] border border-[#F5A623]/30 bg-[#FFF8EA] p-4">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F5A623] text-[#071527]">
                            {bundleContext.type === "OFFER" ? (
                              <Gift className="h-5 w-5" />
                            ) : (
                              <PackageCheck className="h-5 w-5" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#F5A623]">
                              {bundleContext.type === "OFFER"
                                ? "Offer bundle"
                                : "Road package"}
                            </p>

                            <h3 className="mt-1 truncate text-sm font-black text-[#071527]">
                              {bundleContext.title}
                            </h3>

                            <p className="mt-1 text-xs font-semibold leading-5 text-[#60728D]">
                              Must be booked fully ·{" "}
                              {isBundleDataLoading
                                ? "..."
                                : bundleContext.count}{" "}
                              billboards
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="mt-4 rounded-[1.15rem] bg-[#122B4E] p-4 text-white shadow-md shadow-[#122B4E]/12">
                      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#F5A623]">
                        Total price
                      </p>

                      <p className="mt-2 text-3xl font-black leading-none">
                        {formatBillboardTotalPrice(displayBillboard)}
                      </p>

                      <p className="mt-1 text-sm font-semibold text-white/70">
                        / {formatBillboardPricingUnit(displayBillboard)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleCart}
                      disabled={Boolean(
                        isBundleDataLoading ||
                        (selectedBundle && selectedForBooking),
                      )}
                      className={`mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[1rem] px-5 text-sm font-black shadow-md transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 ${
                        selectedForBooking
                          ? "bg-[#F5A623] text-[#071527] shadow-[#F5A623]/18 hover:bg-[#ffb432]"
                          : "border border-[#122B4E]/10 bg-white text-[#122B4E] shadow-slate-200/80 hover:border-[#F5A623] hover:bg-[#F5A623]/10"
                      }`}
                    >
                      {selectedForBooking ? (
                        <>
                          <Check className="h-4 w-4" />
                          {selectedBadgeLabel}
                        </>
                      ) : (
                        <>
                          {isBundleDataLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Plus className="h-4 w-4" />
                          )}
                          {addButtonLabel}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!isAuthenticated) return;
                        if (isBundleDataLoading) return;

                        if (selectedBillboards.length === 0) {
                          handleToggleCart();
                        }

                        setBookingOpen(true);
                      }}
                      disabled={!isAuthenticated || isBundleDataLoading}
                      className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-[1rem] bg-[#F5A623] px-5 text-sm font-black text-[#071527] shadow-md shadow-[#F5A623]/18 transition hover:-translate-y-0.5 hover:bg-[#ffb432] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
                    >
                      <CalendarCheck className="h-4 w-4" />
                      {isAuthenticated ? "Request booking" : "Login to book"}
                    </button>

                    {!isAuthenticated && (
                      <Link
                        href={`/customer/login?redirect=/billboards/${billboard.id}`}
                        className="mt-3 flex h-11 w-full items-center justify-center rounded-[1rem] border border-slate-200 bg-white text-sm font-black text-[#122B4E] transition hover:border-[#F5A623]/60 hover:bg-[#FFF8EA]"
                      >
                        Sign in first
                      </Link>
                    )}
                  </section>

                  {selectedBillboards.length > 0 && (
                    <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#F5A623]">
                            Request Cart
                          </p>

                          <h3 className="mt-1 text-lg font-black text-[#071527]">
                            {selectedBundle
                              ? selectedBundle.title
                              : "Selected billboards"}
                          </h3>

                          {selectedBundle && (
                            <p className="mt-1 text-xs font-bold text-[#60728D]">
                              Full{" "}
                              {selectedBundle.type === "OFFER"
                                ? "offer"
                                : "road package"}{" "}
                              selected. Individual items cannot be removed.
                            </p>
                          )}
                        </div>

                        <span className="rounded-full bg-[#122B4E] px-3 py-1.5 text-xs font-black text-white">
                          {selectedBillboards.length}
                        </span>
                      </div>

                      <div className="mt-4 space-y-2">
                        {selectedBillboards.map((item) => (
                          <div
                            key={item.id}
                            className={`flex items-center gap-3 rounded-[1rem] border p-2 ${
                              item.id === billboard.id
                                ? "border-[#F5A623]/50 bg-[#FFF8EA]"
                                : "border-slate-200 bg-[#F8FAFC]"
                            }`}
                          >
                            <CartBillboardThumb billboard={item} />

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-black text-[#071527]">
                                {item.title}
                              </p>

                              <p className="mt-0.5 truncate text-xs font-semibold text-[#60728D]">
                                {formatBillboardType(item)} ·{" "}
                                {formatBillboardTotalPrice(item)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveBillboardFromCart(item.id)
                              }
                              disabled={Boolean(selectedBundle)}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.8rem] border border-red-100 bg-red-50 text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                              aria-label="Remove billboard from request"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>

                      {selectedBundle && (
                        <button
                          type="button"
                          onClick={clearCart}
                          className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-[1rem] border border-red-100 bg-red-50 px-4 text-sm font-black text-red-500 transition hover:bg-red-100"
                        >
                          <Trash2 className="h-4 w-4" />
                          Clear full selection
                        </button>
                      )}
                    </section>
                  )}

                  <PublicBillboardAvailabilityCalendar
                    billboardId={billboard.id}
                  />
                </aside>
              </div>

              <section className="mt-5 rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm">
                <div>
                  <h2 className="text-xl font-black text-[#071527]">
                    Location
                  </h2>

                  <p className="mt-1 text-sm font-semibold text-[#60728D]">
                    Exact billboard position on map.
                  </p>
                </div>

                <div className="mt-4 overflow-hidden rounded-[1.25rem]">
                  <PublicBillboardLocationMap
                    latitude={billboard.latitude}
                    longitude={billboard.longitude}
                    title={billboard.title}
                  />
                </div>
              </section>
            </>
          )}
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}

function PrintedSubtypeSelector({
  selected,
  onChange,
  currency,
  localFlexPrice,
  internationalFlexPrice,
  localStandardPrice,
  internationalStandardPrice,
  compact = false,
}: {
  selected: PrintedBookingSubtype;
  onChange: (value: PrintedBookingSubtype) => void;
  currency: string;
  localFlexPrice: number;
  internationalFlexPrice: number;
  localStandardPrice: number;
  internationalStandardPrice: number;
  compact?: boolean;
}) {
  return (
    <div className="mt-4 rounded-[1.15rem] border border-[#F5A623]/30 bg-[#FFF8EA] p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#F5A623]">
            Printed type
          </p>

          <h3 className="mt-1 text-sm font-black text-[#071527]">
            Choose Flex or Reflected
          </h3>
        </div>

        {!compact && (
          <p className="text-xs font-bold text-[#60728D]">
            The selected type will be used in booking.
          </p>
        )}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onChange("FLEX")}
          className={`rounded-2xl border p-3 text-left transition ${
            selected === "FLEX"
              ? "border-[#F5A623] bg-[#F5A623] text-[#071527] shadow-lg shadow-[#F5A623]/15"
              : "border-slate-200 bg-white text-[#122B4E] hover:border-[#F5A623]/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-black">Flex</p>

            {selected === "FLEX" && <Check className="h-4 w-4" />}
          </div>

          <p className="mt-2 text-xs font-bold opacity-80">
            Local: {formatMoneyNumber(localFlexPrice, currency)}
          </p>

          {!compact && (
            <p className="mt-1 text-xs font-bold opacity-80">
              International:{" "}
              {formatMoneyNumber(internationalFlexPrice, currency)}
            </p>
          )}
        </button>

        <button
          type="button"
          onClick={() => onChange("Reflected")}
          className={`rounded-2xl border p-3 text-left transition ${
            selected === "Reflected"
              ? "border-[#F5A623] bg-[#F5A623] text-[#071527] shadow-lg shadow-[#F5A623]/15"
              : "border-slate-200 bg-white text-[#122B4E] hover:border-[#F5A623]/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-black">Reflected</p>

            {selected === "Reflected" && <Check className="h-4 w-4" />}
          </div>

          <p className="mt-2 text-xs font-bold opacity-80">
            Local: {formatMoneyNumber(localStandardPrice, currency)}
          </p>

          {!compact && (
            <p className="mt-1 text-xs font-bold opacity-80">
              International:{" "}
              {formatMoneyNumber(internationalStandardPrice, currency)}
            </p>
          )}
        </button>
      </div>
    </div>
  );
}

function QuickInfoCard({
  icon,
  label,
  value,
  subValue,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  subValue?: string;
}) {
  return (
    <div className="rounded-[1rem] border border-slate-200 bg-[#F8FAFC] p-3">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.8rem] bg-[#122B4E]/8 text-[#122B4E]">
          {icon}
        </span>

        <p className="text-[9px] font-black uppercase tracking-[0.14em] text-[#7B8EA8]">
          {label}
        </p>
      </div>

      <p className="mt-2 line-clamp-2 text-sm font-black leading-5 text-[#122B4E]">
        {value}
      </p>

      {subValue && (
        <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-[#60728D]">
          {subValue}
        </p>
      )}
    </div>
  );
}

function CartBillboardThumb({ billboard }: { billboard: Billboard }) {
  const image = getBillboardCoverImage(billboard);

  return (
    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-[0.9rem] bg-[#122B4E] text-white shadow-sm">
      {image ? (
        <img
          src={image}
          alt={billboard.title}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <RadioTower className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}

function prepareBillboardForBooking(
  billboard: PublicPricingBillboard,
  selectedPrintedSubtype: PrintedBookingSubtype,
): Billboard {
  if (billboard.type !== "PRINTED") {
    return billboard;
  }

  const selectedPrice =
    selectedPrintedSubtype === "Reflected"
      ? getPrintedLocalStandardPrice(billboard)
      : getPrintedLocalFlexPrice(billboard);

  const selectedInternationalPrice =
    selectedPrintedSubtype === "Reflected"
      ? getPrintedInternationalStandardPrice(billboard)
      : getPrintedInternationalFlexPrice(billboard);

  return {
    ...billboard,
    printedSubtype: selectedPrintedSubtype,
    localPrice: selectedPrice,
    internationalPrice: selectedInternationalPrice,
    price: selectedPrice,
  };
}

function getPrintedLocalFlexPrice(billboard: PublicPricingBillboard) {
  return toNumber(billboard.localFlexPrice ?? billboard.localPrice);
}

function getPrintedInternationalFlexPrice(billboard: PublicPricingBillboard) {
  return toNumber(
    billboard.internationalFlexPrice ?? billboard.internationalPrice,
  );
}

function getPrintedLocalStandardPrice(billboard: PublicPricingBillboard) {
  return (
    getPrintedLocalFlexPrice(billboard) +
    toNumber(billboard.localStandardAddedValue)
  );
}

function getPrintedInternationalStandardPrice(
  billboard: PublicPricingBillboard,
) {
  return (
    getPrintedInternationalFlexPrice(billboard) +
    toNumber(billboard.internationalStandardAddedValue)
  );
}

function toNumber(value: unknown) {
  const numeric = Number(value ?? 0);

  return Number.isFinite(numeric) ? numeric : 0;
}

function formatMoneyNumber(value: number, currency: string) {
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value)} ${currency}`;
}
