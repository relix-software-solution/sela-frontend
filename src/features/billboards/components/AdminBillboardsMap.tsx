"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import {
  Building2,
  Eye,
  HelpCircle,
  Loader2,
  MapPin,
  MousePointerClick,
  RadioTower,
  Search,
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

type AdminBillboardsMapProps = {
  billboards: Billboard[];
  onViewBillboard: (billboard: Billboard) => void;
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

export function AdminBillboardsMap({
  billboards,
  onViewBillboard,
}: AdminBillboardsMapProps) {
  const [instructionsOpen, setInstructionsOpen] = useState(false);

  const approvedBillboards = useMemo(
    () => normalizeMapBillboards(billboards, { approvedOnly: true }),
    [billboards],
  );

  const center = useMemo<[number, number]>(() => {
    const first = approvedBillboards[0];

    if (first) {
      return [first.latitude, first.longitude];
    }

    return [33.5138, 36.2765];
  }, [approvedBillboards]);

  return (
    <div className="relative h-full min-h-140 overflow-hidden rounded-[1.75rem] border border-white/70 bg-[#071527]">
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom
        className="z-0 h-full w-full"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapBounds billboards={approvedBillboards} />
        <MapSearchControl />

        {approvedBillboards.map((billboard) => (
          <Marker
            key={billboard.id}
            position={[billboard.latitude, billboard.longitude]}
            icon={getUnifiedBillboardMapIcon(billboard)}
          >
            <Popup className="sela-leaflet-popup" closeButton={false}>
              <AdminBillboardPopupCard
                billboard={billboard}
                onViewBillboard={onViewBillboard}
              />
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <div className="absolute bottom-20 left-4 z-[400]">
        <button
          type="button"
          onClick={() => setInstructionsOpen((current) => !current)}
          className={`flex h-11 w-11 items-center justify-center rounded-2xl border border-white/70 bg-white/95 shadow-xl shadow-[#071527]/15 backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white ${
            instructionsOpen ? "text-[#122B4E]" : "text-[#F5A623]"
          }`}
          aria-label="Map instructions"
          title="Map instructions"
        >
          <HelpCircle className="h-5 w-5" />
        </button>

        <AdminMapInstructionsPanel
          open={instructionsOpen}
          approvedCount={approvedBillboards.length}
          totalCount={billboards.length}
          onClose={() => setInstructionsOpen(false)}
        />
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

function AdminMapInstructionsPanel({
  open,
  approvedCount,
  totalCount,
  onClose,
}: {
  open: boolean;
  approvedCount: number;
  totalCount: number;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="mt-2 w-[300px] overflow-hidden rounded-[1.35rem] border border-white/70 bg-white/95 shadow-2xl shadow-[#071527]/18 backdrop-blur-xl">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-[#F8FAFC] px-4 py-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#F5A623]">
            Public Map
          </p>

          <h3 className="mt-1 text-sm font-black text-[#071527]">
            Admin map guide
          </h3>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#122B4E] transition hover:border-red-200 hover:bg-red-50 hover:text-red-500"
          aria-label="Close map instructions"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-2.5 p-3">
        <InstructionRow
          icon={<RadioTower className="h-4 w-4" />}
          title="Approved billboards only"
          description="This map shows billboards that are approved and visible publicly."
        />

        <InstructionRow
          icon={<MousePointerClick className="h-4 w-4" />}
          title="Open billboard card"
          description="Click any marker to preview location, company, price, and details."
        />

        <InstructionRow
          icon={<Eye className="h-4 w-4" />}
          title="Review details"
          description="Use View details to inspect the full billboard information."
        />

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="rounded-[1rem] border border-slate-100 bg-[#F8FAFC] px-3 py-2">
            <p className="text-[9px] font-black uppercase tracking-[0.14em] text-[#7B8EA8]">
              Approved
            </p>

            <p className="mt-1 text-lg font-black text-[#122B4E]">
              {approvedCount}
            </p>
          </div>

          <div className="rounded-[1rem] border border-slate-100 bg-[#F8FAFC] px-3 py-2">
            <p className="text-[9px] font-black uppercase tracking-[0.14em] text-[#7B8EA8]">
              Total
            </p>

            <p className="mt-1 text-lg font-black text-[#122B4E]">
              {totalCount}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function InstructionRow({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-3 rounded-[1rem] border border-slate-100 bg-white px-3 py-2.5 shadow-sm">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.85rem] bg-[#122B4E]/8 text-[#122B4E]">
        {icon}
      </div>

      <div className="min-w-0">
        <h4 className="text-xs font-black text-[#071527]">{title}</h4>

        <p className="mt-0.5 text-[11px] font-semibold leading-5 text-[#60728D]">
          {description}
        </p>
      </div>
    </div>
  );
}

function AdminBillboardPopupCard({
  billboard,
  onViewBillboard,
}: {
  billboard: NormalizedBillboard;
  onViewBillboard: (billboard: Billboard) => void;
}) {
  const coverImage = getBillboardCoverImage(billboard);

  const location =
    [billboard.city, billboard.province, billboard.country]
      .filter(Boolean)
      .join(", ") || "No location";

  const price = billboard.price
    ? `${formatBillboardTotalPrice(billboard)}${
        billboard.pricingUnit ? ` / ${billboard.pricingUnit}` : ""
      }`
    : "Not set";

  return (
    <div className="w-[250px] overflow-hidden rounded-[1.35rem] bg-white shadow-none">
      <div className="relative h-[132px] overflow-hidden bg-[#122B4E]">
        {coverImage ? (
          <img
            src={coverImage}
            alt={billboard.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white">
            <RadioTower className="h-8 w-8 opacity-90" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#071527]/75 via-[#071527]/10 to-transparent" />

        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
          <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.12em] text-white shadow-sm">
            Approved
          </span>

          <span className="rounded-full bg-white/95 px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.12em] text-[#122B4E] shadow-sm">
            {billboard.type || "DIGITAL"}
          </span>
        </div>

        <div className="absolute bottom-2.5 left-3 right-3">
          <h3 className="line-clamp-1 text-base font-black leading-5 text-white">
            {billboard.title}
          </h3>
        </div>
      </div>

      <div className="p-3">
        <div className="flex items-start gap-1.5 text-[11px] font-bold leading-4 text-slate-500">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5A623]" />

          <span className="line-clamp-1">{location}</span>
        </div>

        <div className="mt-2.5 space-y-1.5">
          <CompactInfoRow
            icon={<Building2 className="h-3 w-3" />}
            label="Company"
            value={billboard.company?.name || billboard.companyId || "—"}
          />

          <CompactInfoRow
            icon={<Wallet className="h-3 w-3" />}
            label="Price"
            value={price}
          />
        </div>

        <button
          type="button"
          onClick={() => onViewBillboard(billboard)}
          className="mt-2.5 flex h-9 w-full items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-3 text-xs font-black text-white shadow-md shadow-[#122B4E]/15 transition hover:-translate-y-0.5 hover:bg-[#0d213d]"
        >
          <Eye className="h-3.5 w-3.5" />
          View details
        </button>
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
    <div className="flex min-w-0 items-center gap-2 rounded-xl bg-[#F8FAFC] px-2.5 py-2">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#122B4E]/8 text-[#122B4E]">
        {icon}
      </span>

      <div className="min-w-0">
        <p className="text-[8px] font-black uppercase tracking-[0.15em] text-[#7B8EA8]">
          {label}
        </p>

        <p className="mt-0.5 truncate text-[11px] font-black leading-4 text-[#122B4E]">
          {value}
        </p>
      </div>
    </div>
  );
}

function MapBounds({ billboards }: { billboards: NormalizedBillboard[] }) {
  const map = useMap();

  useEffect(() => {
    if (billboards.length === 0) return;

    const bounds = L.latLngBounds(
      billboards.map((billboard) => [billboard.latitude, billboard.longitude]),
    );

    map.fitBounds(bounds, {
      padding: [60, 60],
      maxZoom: 14,
    });
  }, [billboards, map]);

  return null;
}
