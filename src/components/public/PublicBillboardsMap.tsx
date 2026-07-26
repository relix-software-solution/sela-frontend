"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import {
  CalendarDays,
  Check,
  Eye,
  Gift,
  Loader2,
  MapPin,
  PackageCheck,
  Plus,
  RadioTower,
  Ruler,
  Search,
  ShoppingCart,
  Wallet,
  X,
} from "lucide-react";

import type { Billboard } from "@/types/billboard";
import { getBillboardCoverImage } from "@/lib/billboard";
import { formatBillboardTotalPrice } from "@/lib/billboard-display";
import {
  getUnifiedBillboardMapIcon,
  normalizeMapBillboards,
  type NormalizedMapBillboard,
} from "@/lib/billboard-map-icons";
import { toast } from "sonner";

type BillboardBundleContext = {
  type: "OFFER" | "ROAD_PACKAGE";
  title: string;
  count: number;
};

type PublicBillboardsMapProps = {
  billboards: Billboard[];
  selectedBillboard?: Billboard | null;
  resultsCollapsed?: boolean;
  onViewBillboard: (billboard: Billboard) => void;

  selectedBillboardIds?: string[];
  canAddToRequest?: boolean;
  onToggleBookingSelection?: (billboard: Billboard) => void;

  getBillboardBundleContext?: (
    billboardId: string,
  ) => BillboardBundleContext | null;
  bookingLockedByBundle?: boolean;
};

type NormalizedBillboard = NormalizedMapBillboard;

type NominatimSearchResult = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  name?: string;
  type?: string;
  class?: string;
  boundingbox?: [string, string, string, string];
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
    road?: string;
    suburb?: string;
    neighbourhood?: string;
  };
};

type PickedSearchPlace = {
  latitude: number;
  longitude: number;
  title: string;
  subtitle: string;
};

const searchedPlaceIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      width:42px;
      height:42px;
      border-radius:9999px;
      background:#F5A623;
      border:4px solid #ffffff;
      box-shadow:0 16px 32px rgba(7,21,39,.25);
      display:flex;
      align-items:center;
      justify-content:center;
      color:#071527;
      font-size:20px;
      font-weight:900;
      line-height:1;
    ">
      ⌖
    </div>
  `,
  iconSize: [42, 42],
  iconAnchor: [21, 42],
  popupAnchor: [0, -38],
});

export function PublicBillboardsMap({
  billboards,
  selectedBillboard,
  resultsCollapsed = false,
  onViewBillboard,
  selectedBillboardIds = [],
  canAddToRequest = false,
  onToggleBookingSelection,
  getBillboardBundleContext,
  bookingLockedByBundle = false,
}: PublicBillboardsMapProps) {
  const markerRefs = useRef<Record<string, L.Marker | null>>({});

  const validBillboards = useMemo(
    () => normalizeMapBillboards(billboards, { approvedOnly: true }),
    [billboards],
  );

  const selectedNormalizedBillboard = useMemo(() => {
    if (!selectedBillboard) return null;

    return (
      validBillboards.find(
        (billboard) => billboard.id === selectedBillboard.id,
      ) ?? null
    );
  }, [selectedBillboard, validBillboards]);

  const center = useMemo<[number, number]>(() => {
    const first = validBillboards[0];

    if (first) return [first.latitude, first.longitude];

    return [33.5138, 36.2765];
  }, [validBillboards]);

  return (
    <div className="relative h-full min-h-0 overflow-hidden rounded-[2rem] border border-white/70 bg-[#071527] shadow-2xl shadow-[#071527]/12">
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom
        zoomControl={false}
        className="z-0 h-full w-full"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapInitialBounds billboards={validBillboards} />
        <MapResizeHandler resultsCollapsed={resultsCollapsed} />

        <MapSelectedBillboardFocus
          selectedBillboard={selectedNormalizedBillboard}
          markerRefs={markerRefs}
        />

        <MapSearchControl />
        <MapZoomControls />

        {validBillboards.map((billboard) => {
          const isSelected = selectedBillboard?.id === billboard.id;
          const selectedForBooking = selectedBillboardIds.includes(
            billboard.id,
          );
          const bundleContext =
            getBillboardBundleContext?.(billboard.id) ?? null;

          return (
            <Marker
              key={billboard.id}
              position={[billboard.latitude, billboard.longitude]}
              icon={getUnifiedBillboardMapIcon(billboard, {
                active: isSelected || selectedForBooking,
              })}
              ref={(marker) => {
                markerRefs.current[billboard.id] = marker;
              }}
              eventHandlers={{
                click: () => {
                  onViewBillboard(billboard);
                },
              }}
            >
              <Popup
                className="sela-leaflet-popup"
                closeButton={false}
                autoPan
                keepInView
                minWidth={285}
                maxWidth={300}
                autoPanPaddingTopLeft={[24, 40]}
                autoPanPaddingBottomRight={[24, 24]}
              >
                <PublicMapPopupCard
                  billboard={billboard}
                  selectedForBooking={selectedForBooking}
                  canAddToRequest={canAddToRequest}
                  bundleContext={bundleContext}
                  bookingLockedByBundle={bookingLockedByBundle}
                  onViewBillboard={onViewBillboard}
                  onToggleBookingSelection={onToggleBookingSelection}
                />
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      <div className="pointer-events-none absolute bottom-4 left-4 z-[400] rounded-[1.5rem] border border-white/10 bg-[#122B4E]/94 px-4 py-3 text-white shadow-xl shadow-[#071527]/20 backdrop-blur-2xl">
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#F5A623]">
          Visible on map
        </p>

        <p className="mt-1 text-sm font-black">
          {validBillboards.length} billboard
          {validBillboards.length === 1 ? "" : "s"}
        </p>
      </div>
    </div>
  );
}

function MapSearchControl() {
  const map = useMap();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const skipNextSearchRef = useRef(false);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimSearchResult[]>([]);
  const [pickedPlace, setPickedPlace] = useState<PickedSearchPlace | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!containerRef.current) return;

    L.DomEvent.disableClickPropagation(containerRef.current);
    L.DomEvent.disableScrollPropagation(containerRef.current);
  }, []);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target as Node | null;

      if (!target) return;
      if (containerRef.current?.contains(target)) return;

      setIsOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, []);

  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    const value = query.trim();

    if (value.length < 2) {
      abortRef.current?.abort();
      setResults([]);
      setErrorMessage("");
      setIsLoading(false);
      setIsOpen(false);
      return;
    }

    const timeout = window.setTimeout(() => {
      void searchPlaces(value, false);
    }, 450);

    return () => window.clearTimeout(timeout);
  }, [query]);

  async function searchPlaces(value: string, selectFirst: boolean) {
    const term = value.trim();

    if (term.length < 2) {
      setResults([]);
      setErrorMessage("اكتب اسم منطقة أو مدينة للبحث.");
      return;
    }

    abortRef.current?.abort();

    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorMessage("");

    try {
      const params = new URLSearchParams({
        q: term,
        format: "jsonv2",
        addressdetails: "1",
        limit: "7",
        "accept-language": "ar,en",
      });

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        {
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        throw new Error("Search request failed");
      }

      const data = (await response.json()) as NominatimSearchResult[];

      setResults(data);
      setIsOpen(true);

      if (data.length === 0) {
        setErrorMessage("لم نجد هذا المكان. جرّب كتابة الاسم بشكل أوضح.");
        return;
      }

      if (selectFirst) {
        selectSearchResult(data[0]);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      setResults([]);
      setErrorMessage("تعذّر تنفيذ البحث الآن. جرّب مرة ثانية بعد قليل.");
    } finally {
      setIsLoading(false);
    }
  }

  function selectSearchResult(result: NominatimSearchResult) {
    const latitude = Number(result.lat);
    const longitude = Number(result.lon);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setErrorMessage("النتيجة غير صالحة. جرّب اختيار نتيجة ثانية.");
      return;
    }

    const title = getSearchResultTitle(result);
    const subtitle = getSearchResultSubtitle(result);

    setPickedPlace({
      latitude,
      longitude,
      title,
      subtitle,
    });

    abortRef.current?.abort();
    skipNextSearchRef.current = true;

    setQuery(title);
    setResults([]);
    setIsOpen(false);
    setErrorMessage("");
    inputRef.current?.blur();

    if (result.boundingbox) {
      const [south, north, west, east] = result.boundingbox.map(Number);

      if ([south, north, west, east].every((value) => Number.isFinite(value))) {
        map.fitBounds(
          [
            [south, west],
            [north, east],
          ],
          {
            padding: [80, 80],
            maxZoom: 16,
          },
        );

        return;
      }
    }

    map.flyTo([latitude, longitude], Math.max(map.getZoom(), 15), {
      duration: 0.85,
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (results.length > 0) {
      selectSearchResult(results[0]);
      return;
    }

    void searchPlaces(query, true);
  }

  function clearSearch() {
    abortRef.current?.abort();
    skipNextSearchRef.current = false;

    setQuery("");
    setResults([]);
    setPickedPlace(null);
    setErrorMessage("");
    setIsOpen(false);
    setIsLoading(false);

    inputRef.current?.focus();
  }

  return (
    <>
      <div
        ref={containerRef}
        className="absolute left-1/2 top-4 z-[520] w-[min(300px,calc(100%-7rem))] -translate-x-1/2 sm:w-[320px]"
      >
        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-2xl border border-white/70 bg-white/95 shadow-xl shadow-[#071527]/15 backdrop-blur-2xl"
        >
          <div className="flex items-center gap-1.5 px-2 py-1.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#122B4E]">
              <Search className="h-4 w-4" />
            </div>

            <input
              ref={inputRef}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPickedPlace(null);
                setIsOpen(true);
              }}
              onFocus={() => {
                if (results.length > 0) {
                  setIsOpen(true);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  setIsOpen(false);
                  inputRef.current?.blur();
                }
              }}
              aria-label="Search map"
              className="h-9 min-w-0 flex-1 bg-transparent text-xs font-bold text-[#071527] outline-none"
            />

            {query && (
              <button
                type="button"
                onClick={clearSearch}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-[#122B4E]"
                aria-label="Clear map search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-8 shrink-0 items-center justify-center gap-1 rounded-xl bg-[#F5A623] px-3 text-[11px] font-black text-[#071527] transition hover:bg-[#ffb432] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : null}
              Search
            </button>
          </div>

          {(isOpen || errorMessage) &&
            (query.trim().length >= 2 || errorMessage) && (
              <div className="max-h-[260px] overflow-y-auto border-t border-slate-100 bg-white px-2 py-2">
                {errorMessage && (
                  <div className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold leading-5 text-red-600">
                    {errorMessage}
                  </div>
                )}

                {isLoading && results.length === 0 && !errorMessage && (
                  <div className="flex items-center gap-2 rounded-xl px-3 py-3 text-xs font-bold text-[#122B4E]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#F5A623]" />
                    Searching...
                  </div>
                )}

                {!isLoading &&
                  results.length > 0 &&
                  results.map((result) => (
                    <button
                      key={result.place_id}
                      type="button"
                      onClick={() => selectSearchResult(result)}
                      className="flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-[#F8FAFC]"
                    >
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F5A623]/15 text-[#122B4E]">
                        <MapPin className="h-3.5 w-3.5" />
                      </span>

                      <span className="min-w-0">
                        <span className="block truncate text-xs font-black text-[#071527]">
                          {getSearchResultTitle(result)}
                        </span>

                        <span className="mt-0.5 line-clamp-2 text-[11px] font-semibold leading-4 text-slate-500">
                          {getSearchResultSubtitle(result)}
                        </span>
                      </span>
                    </button>
                  ))}
              </div>
            )}
        </form>
      </div>

      {pickedPlace && (
        <Marker
          position={[pickedPlace.latitude, pickedPlace.longitude]}
          icon={searchedPlaceIcon}
        >
          <Popup closeButton={false}>
            <div className="w-56">
              <p className="text-sm font-black text-[#071527]">
                {pickedPlace.title}
              </p>

              {pickedPlace.subtitle && (
                <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
                  {pickedPlace.subtitle}
                </p>
              )}
            </div>
          </Popup>
        </Marker>
      )}
    </>
  );
}

function getSearchResultTitle(result: NominatimSearchResult) {
  if (result.name?.trim()) return result.name.trim();

  return result.display_name.split(",")[0]?.trim() || "Selected place";
}

function getSearchResultSubtitle(result: NominatimSearchResult) {
  const parts = result.display_name
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.slice(1, 5).join(", ");
}

function PublicMapPopupCard({
  billboard,
  selectedForBooking,
  canAddToRequest,
  bundleContext,
  bookingLockedByBundle,
  onViewBillboard,
  onToggleBookingSelection,
  onNeedDates,
}: {
  billboard: NormalizedBillboard;
  selectedForBooking: boolean;
  canAddToRequest: boolean;
  bundleContext: BillboardBundleContext | null;
  bookingLockedByBundle: boolean;
  onViewBillboard: (billboard: Billboard) => void;
  onToggleBookingSelection?: (billboard: Billboard) => void;
  onNeedDates?: () => void;
}) {
  const router = useRouter();
  const coverImage = getBillboardCoverImage(billboard);

  const needsDatesFirst = !canAddToRequest && !selectedForBooking;

  const location =
    [billboard.city, billboard.province, billboard.country]
      .filter(Boolean)
      .join(", ") || "No location";

  const normalizedPricingUnit =
    billboard.pricingUnit?.toLowerCase() === "month"
      ? "Mo"
      : billboard.pricingUnit;

  const price =
    formatBillboardTotalPrice(billboard) !== "Contact"
      ? `${formatBillboardTotalPrice(billboard)}${
          normalizedPricingUnit ? ` / ${normalizedPricingUnit}` : ""
        }`
      : "Not set";

  const addLabel = bundleContext
    ? bundleContext.type === "OFFER"
      ? `Offer (${bundleContext.count})`
      : `Package (${bundleContext.count})`
    : "Add";

  function handleBookingClick() {
    if (needsDatesFirst) {
      toast.warning("Select booking dates first", {
        description:
          "Choose the start and end dates before adding this billboard to your request.",
      });

      onNeedDates?.();
      return;
    }

    if (bookingLockedByBundle && selectedForBooking) {
      toast.info("This item is part of a package", {
        description:
          "Package items must be booked together, so this billboard cannot be removed alone.",
      });

      return;
    }

    onToggleBookingSelection?.(billboard);
  }

  return (
    <div className="w-[285px] overflow-hidden rounded-[1.15rem] bg-white shadow-none">
      <div className="relative h-[150px] overflow-hidden bg-[#122B4E]">
        {coverImage ? (
          <img
            src={coverImage}
            alt={billboard.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white">
            <RadioTower className="h-7 w-7 opacity-90" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#071527]/80 via-[#071527]/20 to-transparent" />

        <div className="absolute left-2 top-2 flex flex-wrap items-center gap-1">
          <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[7px] font-black uppercase tracking-[0.11em] text-white shadow-sm">
            Available
          </span>

          {bundleContext && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5A623] px-2 py-0.5 text-[7px] font-black uppercase tracking-[0.11em] text-[#071527] shadow-sm">
              {bundleContext.type === "OFFER" ? (
                <Gift className="h-2.5 w-2.5" />
              ) : (
                <PackageCheck className="h-2.5 w-2.5" />
              )}
              {bundleContext.type === "OFFER" ? "Offer" : "Package"}
            </span>
          )}
        </div>

        {selectedForBooking && (
          <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#F5A623] text-[#071527] shadow-lg">
            <Check className="h-3.5 w-3.5" />
          </div>
        )}

        <div className="absolute bottom-2.5 left-2.5 right-2.5">
          <h3 className="line-clamp-1 text-sm font-black leading-5 text-white">
            {billboard.title}
          </h3>

          <p className="mt-0.5 line-clamp-1 text-[10px] font-semibold text-white/75">
            {location}
          </p>
        </div>
      </div>

      <div className="p-2.5">
        {bundleContext && (
          <div className="mb-1.5 rounded-lg bg-[#F5A623]/10 px-2 py-1.5">
            <p className="mt-0.5 line-clamp-1 text-[10px] font-black text-[#122B4E]">
              {bundleContext.title}
            </p>

            <p className="mt-0.5 line-clamp-1 text-[9px] font-semibold text-slate-500">
              Books all {bundleContext.count} billboards together.
            </p>
          </div>
        )}

        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          <CompactInfoRow
            icon={<Wallet className="h-3 w-3" />}
            label="Price"
            value={price}
          />

          <CompactInfoRow
            icon={<Ruler className="h-3 w-3" />}
            label="Size"
            value={
              billboard.width && billboard.height
                ? `${billboard.width}m × ${billboard.height}m`
                : "—"
            }
          />
        </div>

        <div className="mt-2 grid grid-cols-[1fr_1fr] gap-1.5">
          <button
            type="button"
            onClick={() => {
              onViewBillboard(billboard);
              router.push(`/billboards/${billboard.id}`);
            }}
            className="flex h-8 items-center justify-center gap-1.5 rounded-xl bg-[#122B4E] px-2.5 text-[11px] font-black text-white shadow-md shadow-[#122B4E]/15 transition hover:-translate-y-0.5 hover:bg-[#0d213d]"
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </button>

          <button
            type="button"
            onClick={handleBookingClick}
            disabled={bookingLockedByBundle && selectedForBooking}
            className={`flex h-8 items-center justify-center gap-1.5 rounded-xl px-2.5 text-[11px] font-black shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
              selectedForBooking
                ? "bg-[#F5A623] text-[#071527] hover:bg-[#ffb432]"
                : needsDatesFirst
                  ? "border border-[#F5A623]/70 bg-[#FFF8EA] text-[#122B4E] hover:bg-[#F5A623]/25"
                  : "border border-[#122B4E]/10 bg-white text-[#122B4E] hover:border-[#F5A623] hover:bg-[#F5A623]/10"
            }`}
          >
            {selectedForBooking ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Full
              </>
            ) : needsDatesFirst ? (
              <>
                <CalendarDays className="h-3.5 w-3.5" />
                Dates first
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                {addLabel}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function CompactInfoRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl bg-[#F8FAFC] px-2 py-2">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#122B4E]/8 text-[#122B4E]">
        {icon}
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[7px] font-black uppercase tracking-[0.12em] text-[#7B8EA8]">
          {label}
        </p>

        <p className="mt-0.5 truncate text-[9.5px] font-black leading-4 text-[#122B4E]">
          {value}
        </p>
      </div>
    </div>
  );
}

function MapInitialBounds({
  billboards,
}: {
  billboards: NormalizedBillboard[];
}) {
  const map = useMap();

  useEffect(() => {
    if (billboards.length === 0) return;

    const bounds = L.latLngBounds(
      billboards.map((billboard) => [billboard.latitude, billboard.longitude]),
    );

    map.fitBounds(bounds, {
      padding: [80, 80],
      maxZoom: 14,
    });
  }, [billboards, map]);

  return null;
}

function MapResizeHandler({ resultsCollapsed }: { resultsCollapsed: boolean }) {
  const map = useMap();

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      map.invalidateSize({
        pan: false,
        debounceMoveend: true,
      });
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [map, resultsCollapsed]);

  return null;
}

function MapSelectedBillboardFocus({
  selectedBillboard,
  markerRefs,
}: {
  selectedBillboard: NormalizedBillboard | null;
  markerRefs: React.MutableRefObject<Record<string, L.Marker | null>>;
}) {
  const map = useMap();

  useEffect(() => {
    if (!selectedBillboard) return;

    const zoom = Math.max(map.getZoom(), 15);

    const billboardLatLng = L.latLng(
      selectedBillboard.latitude,
      selectedBillboard.longitude,
    );

    const markerVerticalOffset = 60;
    const markerPoint = map.project(billboardLatLng, zoom);
    const centeredPoint = markerPoint.subtract([0, markerVerticalOffset]);
    const targetCenter = map.unproject(centeredPoint, zoom);

    let popupTimeout: number | undefined;

    const handleMoveEnd = () => {
      popupTimeout = window.setTimeout(() => {
        markerRefs.current[selectedBillboard.id]?.openPopup();
      }, 120);
    };

    map.once("moveend", handleMoveEnd);

    map.flyTo(targetCenter, zoom, {
      duration: 0.85,
    });

    return () => {
      map.off("moveend", handleMoveEnd);

      if (popupTimeout) {
        window.clearTimeout(popupTimeout);
      }
    };
  }, [map, markerRefs, selectedBillboard]);

  return null;
}

function MapZoomControls() {
  const map = useMap();

  return (
    <div className="absolute right-4 top-4 z-[500] flex flex-col overflow-hidden rounded-full border border-white/70 bg-white/95 shadow-xl shadow-[#071527]/12 backdrop-blur-2xl">
      <button
        type="button"
        onClick={() => map.zoomIn()}
        className="flex h-14 w-14 items-center justify-center text-2xl font-black text-[#122B4E] transition hover:bg-[#F5A623]/12"
        aria-label="Zoom in"
      >
        +
      </button>

      <div className="h-px bg-slate-100" />

      <button
        type="button"
        onClick={() => map.zoomOut()}
        className="flex h-14 w-14 items-center justify-center text-2xl font-black text-[#122B4E] transition hover:bg-[#F5A623]/12"
        aria-label="Zoom out"
      >
        −
      </button>
    </div>
  );
}
