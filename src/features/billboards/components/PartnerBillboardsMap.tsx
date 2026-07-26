"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  HelpCircle,
  Loader2,
  MapPin,
  MousePointerClick,
  Move,
  Pencil,
  Plus,
  RadioTower,
  Search,
  Wallet,
  X,
} from "lucide-react";

import type { Billboard } from "@/types/billboard";
import { getBillboardCoverImage } from "@/lib/billboard";
import { formatBillboardTotalPrice } from "@/lib/billboard-display";
import {
  draftBillboardMapIcon,
  getUnifiedBillboardMapIcon,
  normalizeMapBillboards,
  type NormalizedMapBillboard,
} from "@/lib/billboard-map-icons";

type MapPoint = {
  latitude: number;
  longitude: number;
};

type SearchResultPoint = MapPoint & {
  label: string;
  title: string;
  subtitle: string;
  zoom?: number;
  boundingBox?: [[number, number], [number, number]];
};

type NominatimSearchResult = {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  type?: string;
  class?: string;
  boundingbox?: [string, string, string, string];
  address?: {
    road?: string;
    suburb?: string;
    neighbourhood?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
  };
  namedetails?: {
    name?: string;
    "name:ar"?: string;
    "name:en"?: string;
  };
};

type NormalizedBillboard = NormalizedMapBillboard;

type PartnerBillboardsMapProps = {
  billboards: Billboard[];
  onCreateAtLocation: (point: MapPoint) => void;
  onEditBillboard: (billboard: Billboard) => void;
  onViewBillboard: (billboard: Billboard) => void;
  onMoveBillboard: (billboard: Billboard, point: MapPoint) => void;
};

const searchResultMapIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      width: 34px;
      height: 34px;
      border-radius: 999px 999px 999px 0;
      background: #F5A623;
      border: 3px solid white;
      transform: rotate(-45deg);
      box-shadow: 0 12px 26px rgba(7, 21, 39, 0.28);
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="
        width: 10px;
        height: 10px;
        border-radius: 999px;
        background: #122B4E;
      "></div>
    </div>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 34],
  popupAnchor: [0, -34],
});

function formatPlaceTitle(place: NominatimSearchResult) {
  return (
    place.namedetails?.["name:ar"] ||
    place.namedetails?.name ||
    place.namedetails?.["name:en"] ||
    place.name ||
    place.display_name.split(",")[0] ||
    "Selected location"
  );
}

function formatPlaceSubtitle(place: NominatimSearchResult) {
  const addressParts = [
    place.address?.road,
    place.address?.suburb,
    place.address?.neighbourhood,
    place.address?.city,
    place.address?.town,
    place.address?.village,
    place.address?.state,
    place.address?.country,
  ].filter(Boolean);

  if (addressParts.length > 0) {
    return addressParts.join(", ");
  }

  return place.display_name;
}

function getPlaceBoundingBox(place: NominatimSearchResult) {
  if (!place.boundingbox) return undefined;

  const [south, north, west, east] = place.boundingbox.map(Number);

  if (
    !Number.isFinite(south) ||
    !Number.isFinite(north) ||
    !Number.isFinite(west) ||
    !Number.isFinite(east)
  ) {
    return undefined;
  }

  return [
    [south, west],
    [north, east],
  ] as [[number, number], [number, number]];
}

function normalizeSearchPlace(place: NominatimSearchResult): SearchResultPoint {
  const latitude = Number.parseFloat(place.lat);
  const longitude = Number.parseFloat(place.lon);

  return {
    latitude,
    longitude,
    label: place.display_name,
    title: formatPlaceTitle(place),
    subtitle: formatPlaceSubtitle(place),
    zoom: place.class === "place" ? 13 : 16,
    boundingBox: getPlaceBoundingBox(place),
  };
}

async function searchPlaces(
  query: string,
  signal?: AbortSignal,
): Promise<NominatimSearchResult[]> {
  const params = new URLSearchParams({
    format: "jsonv2",
    q: query,
    limit: "6",
    addressdetails: "1",
    namedetails: "1",
    "accept-language": "ar,en",
  });

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    { signal },
  );

  if (!response.ok) {
    throw new Error("Search request failed");
  }

  return response.json();
}

export function PartnerBillboardsMap({
  billboards,
  onCreateAtLocation,
  onEditBillboard,
  onViewBillboard,
  onMoveBillboard,
}: PartnerBillboardsMapProps) {
  const [draftPoint, setDraftPoint] = useState<MapPoint | null>(null);
  const [instructionsOpen, setInstructionsOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<NominatimSearchResult[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [searchResult, setSearchResult] = useState<SearchResultPoint | null>(
    null,
  );

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextSearchRef = useRef(false);

  const validBillboards = useMemo(
    () => normalizeMapBillboards(billboards),
    [billboards],
  );

  const center = useMemo<[number, number]>(() => {
    const first = validBillboards[0];

    if (first) {
      return [first.latitude, first.longitude];
    }

    return [33.5138, 36.2765];
  }, [validBillboards]);

  const pickSearchPlace = useCallback((place: NominatimSearchResult) => {
    const normalizedPlace = normalizeSearchPlace(place);

    if (
      !Number.isFinite(normalizedPlace.latitude) ||
      !Number.isFinite(normalizedPlace.longitude)
    ) {
      setSearchResult(null);
      setSearchMessage("We found this place, but its coordinates are invalid.");
      return;
    }

    skipNextSearchRef.current = true;

    setSearchResult(normalizedPlace);
    setSearchMessage("");
    setSuggestions([]);
    setSuggestionsOpen(false);
    setSearchQuery(normalizedPlace.title);
  }, []);

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    const query = searchQuery.trim();

    if (query.length < 2) {
      setSuggestions([]);
      setSuggestionsOpen(false);
      setIsLoadingSuggestions(false);
      setSearchMessage("");
      return;
    }

    const controller = new AbortController();

    debounceTimerRef.current = setTimeout(async () => {
      setIsLoadingSuggestions(true);
      setSearchMessage("");

      try {
        const results = await searchPlaces(query, controller.signal);

        setSuggestions(results);
        setSuggestionsOpen(true);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        setSuggestions([]);
        setSuggestionsOpen(false);
      } finally {
        setIsLoadingSuggestions(false);
      }
    }, 350);

    return () => {
      controller.abort();

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchQuery]);

  async function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = searchQuery.trim();

    if (!query) return;

    if (suggestions.length > 0) {
      pickSearchPlace(suggestions[0]);
      return;
    }

    setIsSearching(true);
    setSearchMessage("");

    try {
      const results = await searchPlaces(query);
      const firstResult = results[0];

      if (!firstResult) {
        setSearchResult(null);
        setSuggestions([]);
        setSuggestionsOpen(false);
        setSearchMessage(
          `We couldn't find "${query}". Try adding the city or country.`,
        );
        return;
      }

      pickSearchPlace(firstResult);
    } catch {
      setSearchResult(null);
      setSearchMessage(
        "Search is temporarily unavailable. Please check your connection and try again.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  function handleClearSearch() {
    skipNextSearchRef.current = false;

    setSearchQuery("");
    setSuggestions([]);
    setSuggestionsOpen(false);
    setSearchMessage("");
    setSearchResult(null);
    setIsSearching(false);
    setIsLoadingSuggestions(false);
  }

  return (
    <div className="relative h-full min-h-155 overflow-hidden rounded-[1.75rem] border border-white/70 bg-[#071527]">
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom
        className="z-0 h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapBounds billboards={validBillboards} />
        <MapClickHandler onPickLocation={setDraftPoint} />
        <MapFlyToSearchResult searchResult={searchResult} />

        {validBillboards.map((billboard) => (
          <Marker
            key={billboard.id}
            position={[billboard.latitude, billboard.longitude]}
            icon={getUnifiedBillboardMapIcon(billboard)}
            draggable
            eventHandlers={{
              dragend(event) {
                const marker = event.target;
                const newPosition = marker.getLatLng();

                onMoveBillboard(billboard, {
                  latitude: newPosition.lat,
                  longitude: newPosition.lng,
                });
              },
            }}
          >
            <Popup className="sela-leaflet-popup" closeButton={false}>
              <PartnerBillboardPopupCard
                billboard={billboard}
                onViewBillboard={onViewBillboard}
                onEditBillboard={onEditBillboard}
              />
            </Popup>
          </Marker>
        ))}

        {searchResult && (
          <Marker
            position={[searchResult.latitude, searchResult.longitude]}
            icon={searchResultMapIcon}
          >
            <Popup>
              <div className="w-64">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F5A623] text-[#071527]">
                    <Search className="h-5 w-5" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate font-black text-[#071527]">
                      {searchResult.title}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-xs font-bold text-slate-500">
                      {searchResult.subtitle}
                    </p>
                  </div>
                </div>

                <p className="mt-3 rounded-2xl bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-slate-500">
                  {searchResult.latitude.toFixed(5)},{" "}
                  {searchResult.longitude.toFixed(5)}
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {draftPoint && (
          <Marker
            position={[draftPoint.latitude, draftPoint.longitude]}
            icon={draftBillboardMapIcon}
          >
            <Popup>
              <div className="w-64">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F5A623] text-[#071527]">
                    <MapPin className="h-5 w-5" />
                  </div>

                  <div>
                    <h3 className="font-black text-[#071527]">New location</h3>

                    <p className="mt-1 text-xs font-bold text-slate-500">
                      {draftPoint.latitude.toFixed(5)},{" "}
                      {draftPoint.longitude.toFixed(5)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onCreateAtLocation(draftPoint)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 py-3 text-sm font-black text-white transition hover:bg-[#0d213d]"
                >
                  <Plus className="h-4 w-4" />
                  Create billboard here
                </button>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      <MapSearchControl
        searchQuery={searchQuery}
        suggestions={suggestions}
        isSearching={isSearching}
        isLoadingSuggestions={isLoadingSuggestions}
        searchMessage={searchMessage}
        searchResult={searchResult}
        suggestionsOpen={suggestionsOpen}
        onSearchQueryChange={(value) => {
          setSearchQuery(value);
          setSearchResult(null);
          setSearchMessage("");
          setSuggestionsOpen(true);
        }}
        onSearchSubmit={handleSearchSubmit}
        onSuggestionPick={pickSearchPlace}
        onClearSearch={handleClearSearch}
        onCloseSuggestions={() => setSuggestionsOpen(false)}
        onFocusSearch={() => {
          if (suggestions.length > 0) {
            setSuggestionsOpen(true);
          }
        }}
      />

      <div className="absolute bottom-30 left-4 z-[400]">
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

        <MapInstructionsPanel
          open={instructionsOpen}
          onClose={() => setInstructionsOpen(false)}
        />
      </div>
    </div>
  );
}

function PartnerBillboardPopupCard({
  billboard,
  onViewBillboard,
  onEditBillboard,
}: {
  billboard: NormalizedBillboard;
  onViewBillboard: (billboard: Billboard) => void;
  onEditBillboard: (billboard: Billboard) => void;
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
          <span
            className={`rounded-full px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.12em] text-white shadow-sm ${
              billboard.status === "APPROVED"
                ? "bg-emerald-500"
                : billboard.status === "REJECTED"
                  ? "bg-rose-500"
                  : "bg-[#F5A623] text-[#071527]"
            }`}
          >
            {billboard.status || "DRAFT"}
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
          <PartnerCompactInfoRow
            icon={<Wallet className="h-3 w-3" />}
            label="Price"
            value={price}
          />
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onViewBillboard(billboard)}
            className="flex h-9 items-center justify-center gap-1.5 rounded-[1rem] bg-[#F5A623] px-3 text-xs font-black text-[#071527] shadow-md shadow-[#F5A623]/20 transition hover:-translate-y-0.5 hover:bg-[#e99a18]"
          >
            <Eye className="h-3.5 w-3.5" />
            View
          </button>

          <button
            type="button"
            onClick={() => onEditBillboard(billboard)}
            className="flex h-9 items-center justify-center gap-1.5 rounded-[1rem] bg-[#122B4E] px-3 text-xs font-black text-white shadow-md shadow-[#122B4E]/15 transition hover:-translate-y-0.5 hover:bg-[#0d213d]"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
        </div>
      </div>
    </div>
  );
}

function PartnerCompactInfoRow({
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

function MapSearchControl({
  searchQuery,
  suggestions,
  isSearching,
  isLoadingSuggestions,
  searchMessage,
  searchResult,
  suggestionsOpen,
  onSearchQueryChange,
  onSearchSubmit,
  onSuggestionPick,
  onClearSearch,
  onFocusSearch,
  onCloseSuggestions,
}: {
  searchQuery: string;
  suggestions: NominatimSearchResult[];
  isSearching: boolean;
  isLoadingSuggestions: boolean;
  searchMessage: string;
  searchResult: SearchResultPoint | null;
  suggestionsOpen: boolean;
  onSearchQueryChange: (value: string) => void;
  onSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSuggestionPick: (place: NominatimSearchResult) => void;
  onClearSearch: () => void;
  onFocusSearch: () => void;
  onCloseSuggestions: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target as Node | null;

      if (!target) return;
      if (containerRef.current?.contains(target)) return;

      onCloseSuggestions();
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [onCloseSuggestions]);

  return (
    <div
      ref={containerRef}
      className="absolute left-1/2 top-4 z-[500] w-[min(300px,calc(100%-7rem))] -translate-x-1/2 sm:w-[320px]"
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
    >
      <form
        onSubmit={(event) => {
          onSearchSubmit(event);
          inputRef.current?.blur();
        }}
        className="overflow-hidden rounded-2xl border border-white/70 bg-white/95 shadow-xl shadow-[#071527]/15 backdrop-blur-2xl"
      >
        <div className="flex items-center gap-1.5 px-2 py-1.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#122B4E]">
            <Search className="h-4 w-4" />
          </div>

          <input
            ref={inputRef}
            value={searchQuery}
            onChange={(event) => onSearchQueryChange(event.target.value)}
            onFocus={onFocusSearch}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                onCloseSuggestions();
                inputRef.current?.blur();
              }
            }}
            dir="auto"
            aria-label="Search map"
            className="h-9 min-w-0 flex-1 bg-transparent text-xs font-bold text-[#071527] outline-none"
          />

          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                onClearSearch();
                inputRef.current?.focus();
              }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-[#122B4E]"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}

          <button
            type="submit"
            disabled={isSearching || !searchQuery.trim()}
            className="flex h-8 min-w-16 items-center justify-center rounded-xl bg-[#F5A623] px-3 text-[11px] font-black text-[#071527] transition hover:bg-[#e99a18] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isSearching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              "Search"
            )}
          </button>
        </div>

        {suggestionsOpen && searchQuery.trim().length >= 2 ? (
          <div className="border-t border-slate-100 bg-white">
            {isLoadingSuggestions ? (
              <div className="flex items-center gap-2 px-3 py-3 text-xs font-black text-[#60728D]">
                <Loader2 className="h-4 w-4 animate-spin text-[#F5A623]" />
                Searching...
              </div>
            ) : suggestions.length > 0 ? (
              <div className="max-h-[260px] overflow-y-auto p-2">
                {suggestions.map((place) => (
                  <button
                    key={place.place_id}
                    type="button"
                    onClick={() => {
                      onSuggestionPick(place);
                      inputRef.current?.blur();
                    }}
                    className="flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-start transition hover:bg-[#F8FAFC]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F5A623]/15 text-[#122B4E]">
                      <MapPin className="h-3.5 w-3.5" />
                    </span>

                    <span className="min-w-0">
                      <span className="block truncate text-xs font-black text-[#071527]">
                        {formatPlaceTitle(place)}
                      </span>

                      <span className="mt-0.5 line-clamp-2 text-[11px] font-semibold leading-4 text-[#60728D]">
                        {formatPlaceSubtitle(place)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-start gap-2 px-3 py-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#F5A623]">
                  <AlertCircle className="h-4 w-4" />
                </span>

                <div>
                  <p className="text-xs font-black text-[#071527]">
                    No places found
                  </p>

                  <p className="mt-1 text-[11px] font-semibold leading-4 text-[#60728D]">
                    Try a more specific name.
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </form>

      {searchMessage ? (
        <div className="mt-2 flex items-start gap-3 rounded-2xl border border-amber-100 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-xl">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#F5A623]">
            <AlertCircle className="h-4 w-4" />
          </span>

          <div>
            <p className="text-xs font-black text-[#071527]">
              Location not found
            </p>

            <p className="mt-0.5 text-[11px] font-semibold leading-5 text-[#60728D]">
              {searchMessage}
            </p>
          </div>
        </div>
      ) : searchResult ? (
        <div className="mt-2 flex items-start gap-3 rounded-2xl border border-emerald-100 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-xl">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
          </span>

          <div className="min-w-0">
            <p className="truncate text-xs font-black text-[#071527]">
              {searchResult.title}
            </p>

            <p className="mt-0.5 line-clamp-2 text-[11px] font-semibold leading-5 text-[#60728D]">
              {searchResult.subtitle}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MapInstructionsPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="mt-2 w-[290px] overflow-hidden rounded-[1.35rem] border border-white/70 bg-white/95 shadow-2xl shadow-[#071527]/18 backdrop-blur-xl">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-[#F8FAFC] px-4 py-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#F5A623]">
            Interactive Map
          </p>

          <h3 className="mt-1 text-sm font-black text-[#071527]">
            Quick map guide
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
          icon={<MousePointerClick className="h-4 w-4" />}
          title="Add a billboard"
          description="Click anywhere on the map, then choose Create billboard here."
        />

        <InstructionRow
          icon={<Move className="h-4 w-4" />}
          title="Move billboard"
          description="Drag any existing marker to update its location."
        />

        <InstructionRow
          icon={<Eye className="h-4 w-4" />}
          title="View or edit"
          description="Click a marker to open its quick card, then view or edit."
        />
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

function MapClickHandler({
  onPickLocation,
}: {
  onPickLocation: (point: MapPoint) => void;
}) {
  useMapEvents({
    click(event) {
      onPickLocation({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    },
  });

  return null;
}

function MapFlyToSearchResult({
  searchResult,
}: {
  searchResult: SearchResultPoint | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!searchResult) return;

    if (searchResult.boundingBox) {
      map.fitBounds(searchResult.boundingBox, {
        padding: [70, 70],
        maxZoom: searchResult.zoom ?? 15,
      });

      return;
    }

    map.flyTo(
      [searchResult.latitude, searchResult.longitude],
      searchResult.zoom ?? 15,
      {
        animate: true,
        duration: 1.2,
      },
    );
  }, [map, searchResult]);

  return null;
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
