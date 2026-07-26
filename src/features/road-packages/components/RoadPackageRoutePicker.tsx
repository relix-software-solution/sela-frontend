"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import {
  AlertCircle,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

export type RoutePoint = {
  latitude: number;
  longitude: number;
};

export type RouteBillboardPoint = RoutePoint & {
  order: number;
};

type RoadPackageRoutePickerProps = {
  startPoint: RoutePoint | null;
  endPoint: RoutePoint | null;
  billboardsCount: number;
  billboardPoints: RouteBillboardPoint[];
  onStartPointChange: (point: RoutePoint) => void;
  onEndPointChange: (point: RoutePoint) => void;
  onBillboardPointsChange: (points: RouteBillboardPoint[]) => void;
  onRouteReset: () => void;
};

type NominatimSearchResult = {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  class?: string;
  type?: string;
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

type MapSearchResult = RoutePoint & {
  title: string;
  subtitle: string;
  label: string;
  zoom?: number;
  boundingBox?: [[number, number], [number, number]];
};

const startIcon = L.divIcon({
  className: "",
  html: `<div class="sela-road-route-marker sela-road-route-marker--start">S</div>`,
  iconSize: [44, 44],
  iconAnchor: [22, 22],
});

const endIcon = L.divIcon({
  className: "",
  html: `<div class="sela-road-route-marker sela-road-route-marker--end">E</div>`,
  iconSize: [44, 44],
  iconAnchor: [22, 22],
});

const searchResultIcon = L.divIcon({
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
});

function getPreviewIcon(order: number) {
  return L.divIcon({
    className: "",
    html: `<div class="sela-road-preview-marker">${order}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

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

  return addressParts.length > 0 ? addressParts.join(", ") : place.display_name;
}

function getPlaceBoundingBox(place: NominatimSearchResult) {
  if (!place.boundingbox) return undefined;

  const [south, north, west, east] = place.boundingbox.map(Number);

  if (
    Number.isNaN(south) ||
    Number.isNaN(north) ||
    Number.isNaN(west) ||
    Number.isNaN(east)
  ) {
    return undefined;
  }

  return [
    [south, west],
    [north, east],
  ] as [[number, number], [number, number]];
}

function normalizeSearchPlace(place: NominatimSearchResult): MapSearchResult {
  const latitude = Number.parseFloat(place.lat);
  const longitude = Number.parseFloat(place.lon);

  return {
    latitude,
    longitude,
    title: formatPlaceTitle(place),
    subtitle: formatPlaceSubtitle(place),
    label: place.display_name,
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

export function RoadPackageRoutePicker({
  startPoint,
  endPoint,
  billboardsCount,
  billboardPoints,
  onStartPointChange,
  onEndPointChange,
  onBillboardPointsChange,
  onRouteReset,
}: RoadPackageRoutePickerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<NominatimSearchResult[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [searchResult, setSearchResult] = useState<MapSearchResult | null>(
    null,
  );

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const center: [number, number] = startPoint
    ? [startPoint.latitude, startPoint.longitude]
    : [33.5138, 36.2765];

  const generatedPreviewPoints = useMemo(() => {
    if (!startPoint || !endPoint || billboardsCount <= 0) return [];

    return generatePointsBetween(startPoint, endPoint, billboardsCount).map(
      (point, index) => ({
        ...point,
        order: index + 1,
      }),
    );
  }, [startPoint, endPoint, billboardsCount]);

  useEffect(() => {
    if (!startPoint || !endPoint || billboardsCount <= 0) {
      if (billboardPoints.length > 0) {
        onBillboardPointsChange([]);
      }

      return;
    }

    if (billboardPoints.length === billboardsCount) return;

    onBillboardPointsChange(generatedPreviewPoints);
  }, [
    billboardPoints.length,
    billboardsCount,
    endPoint,
    generatedPreviewPoints,
    onBillboardPointsChange,
    startPoint,
  ]);

  useEffect(() => {
    const query = searchQuery.trim();

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (query.length < 2) {
      setSuggestions([]);
      setSuggestionsOpen(false);
      setIsLoadingSuggestions(false);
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

  const distanceKm = useMemo(() => {
    if (!startPoint || !endPoint) return null;

    return getDistanceKm(startPoint, endPoint);
  }, [startPoint, endPoint]);

  const pickSearchPlace = useCallback((place: NominatimSearchResult) => {
    const normalizedPlace = normalizeSearchPlace(place);

    if (
      Number.isNaN(normalizedPlace.latitude) ||
      Number.isNaN(normalizedPlace.longitude)
    ) {
      setSearchResult(null);
      setSearchMessage("We found this place, but its coordinates are invalid.");
      return;
    }

    setSearchResult(normalizedPlace);
    setSearchQuery(normalizedPlace.title);
    setSearchMessage("");
    setSuggestions([]);
    setSuggestionsOpen(false);
  }, []);

  async function handleSearchSubmit() {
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
          `We couldn't find "${query}". Try adding the city or country, for example: Anas Bin Malik Mosque Damascus, جامع أنس بن مالك دمشق, or Al Mezzeh Damascus.`,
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
    setSearchQuery("");
    setSuggestions([]);
    setSuggestionsOpen(false);
    setSearchMessage("");
    setSearchResult(null);
  }

  function handleRouteReset() {
    onRouteReset();

    setSearchResult(null);
    setSearchMessage("");
    setSuggestions([]);
    setSuggestionsOpen(false);
  }

  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-[#071527] shadow-xl shadow-[#071527]/12">
      <div className="relative h-[430px]">
        <button
          type="button"
          onClick={handleRouteReset}
          disabled={!startPoint && !endPoint && billboardPoints.length === 0}
          className="absolute right-4 bottom-22 z-[500] flex items-center gap-2 rounded-2xl border border-white/70 bg-white/95 px-4 py-3 text-xs font-black text-[#122B4E] shadow-xl shadow-[#071527]/12 backdrop-blur-2xl transition hover:-translate-y-0.5 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          Reset route
        </button>
        <MapContainer
          center={center}
          zoom={13}
          scrollWheelZoom
          zoomControl={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <RouteMapEvents
            startPoint={startPoint}
            endPoint={endPoint}
            onStartPointChange={onStartPointChange}
            onEndPointChange={onEndPointChange}
          />

          <RouteFocus startPoint={startPoint} endPoint={endPoint} />
          <SearchFocus searchResult={searchResult} />

          {searchResult && (
            <Marker
              position={[searchResult.latitude, searchResult.longitude]}
              icon={searchResultIcon}
            >
              <Tooltip direction="top" offset={[0, -22]}>
                {searchResult.title}
              </Tooltip>
            </Marker>
          )}

          {startPoint && (
            <Marker
              position={[startPoint.latitude, startPoint.longitude]}
              icon={startIcon}
              draggable
              eventHandlers={{
                dragend: (event) => {
                  const marker = event.target as L.Marker;
                  const position = marker.getLatLng();

                  onStartPointChange({
                    latitude: position.lat,
                    longitude: position.lng,
                  });
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -20]}>
                Start point
              </Tooltip>
            </Marker>
          )}

          {endPoint && (
            <Marker
              position={[endPoint.latitude, endPoint.longitude]}
              icon={endIcon}
              draggable
              eventHandlers={{
                dragend: (event) => {
                  const marker = event.target as L.Marker;
                  const position = marker.getLatLng();

                  onEndPointChange({
                    latitude: position.lat,
                    longitude: position.lng,
                  });
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -20]}>
                End point
              </Tooltip>
            </Marker>
          )}

          {billboardPoints.map((point, index) => (
            <Marker
              key={`billboard-point-${point.order}`}
              position={[point.latitude, point.longitude]}
              icon={getPreviewIcon(point.order)}
              draggable
              eventHandlers={{
                dragend: (event) => {
                  const marker = event.target as L.Marker;
                  const position = marker.getLatLng();

                  const nextPoints = billboardPoints.map((item, itemIndex) =>
                    itemIndex === index
                      ? {
                          ...item,
                          latitude: position.lat,
                          longitude: position.lng,
                        }
                      : item,
                  );

                  onBillboardPointsChange(nextPoints);
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -10]}>
                Billboard {point.order}
              </Tooltip>
            </Marker>
          ))}

          <MapZoomControls />
        </MapContainer>

        <MapSearchBox
          searchQuery={searchQuery}
          suggestions={suggestions}
          suggestionsOpen={suggestionsOpen}
          isLoadingSuggestions={isLoadingSuggestions}
          isSearching={isSearching}
          searchMessage={searchMessage}
          onSearchQueryChange={(value) => {
            setSearchQuery(value);
            setSearchMessage("");
          }}
          onSearchSubmit={handleSearchSubmit}
          onPickSuggestion={pickSearchPlace}
          onClearSearch={handleClearSearch}
          onFocusSearch={() => {
            if (suggestions.length > 0) {
              setSuggestionsOpen(true);
            }
          }}
        />

        <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-[400] grid gap-2 rounded-[1.25rem] border border-white/70 bg-white/95 p-2 shadow-xl backdrop-blur-2xl sm:grid-cols-3">
          <RouteInfoItem
            label="Start"
            value={
              startPoint
                ? `${startPoint.latitude.toFixed(5)}, ${startPoint.longitude.toFixed(5)}`
                : "Click on map"
            }
          />

          <RouteInfoItem
            label="End"
            value={
              endPoint
                ? `${endPoint.latitude.toFixed(5)}, ${endPoint.longitude.toFixed(5)}`
                : "Ctrl / Cmd + click"
            }
          />

          <RouteInfoItem
            label="Distance"
            value={distanceKm ? `~ ${distanceKm.toFixed(2)} km` : "—"}
          />
        </div>
      </div>
    </div>
  );
}

function MapSearchBox({
  searchQuery,
  suggestions,
  suggestionsOpen,
  isLoadingSuggestions,
  isSearching,
  searchMessage,
  onSearchQueryChange,
  onSearchSubmit,
  onPickSuggestion,
  onClearSearch,
  onFocusSearch,
}: {
  searchQuery: string;
  suggestions: NominatimSearchResult[];
  suggestionsOpen: boolean;
  isLoadingSuggestions: boolean;
  isSearching: boolean;
  searchMessage: string;
  onSearchQueryChange: (value: string) => void;
  onSearchSubmit: () => void;
  onPickSuggestion: (place: NominatimSearchResult) => void;
  onClearSearch: () => void;
  onFocusSearch: () => void;
}) {
  return (
    <div
      className="absolute left-4 top-4 z-[600] w-[min(430px,calc(100%-5.5rem))]"
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div
        role="search"
        className="overflow-hidden rounded-[1.35rem] border border-white/70 bg-white/95 shadow-2xl shadow-[#071527]/18 backdrop-blur-2xl"
      >
        <div className="flex items-center gap-2 p-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E]/8 text-[#122B4E]">
            <Search className="h-4.5 w-4.5" />
          </span>

          <input
            value={searchQuery}
            onChange={(event) => onSearchQueryChange(event.target.value)}
            onFocus={onFocusSearch}
            onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.stopPropagation();
                void onSearchSubmit();
              }
            }}
            dir="auto"
            placeholder="Search worldwide, e.g. مكة, Dubai, جامع أنس بن مالك"
            className="h-10 min-w-0 flex-1 bg-transparent text-sm font-bold text-[#071527] outline-none placeholder:text-slate-400"
          />

          {searchQuery ? (
            <button
              type="button"
              onClick={onClearSearch}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-[#122B4E]"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => void onSearchSubmit()}
            disabled={isSearching || !searchQuery.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F5A623] text-[#071527] transition hover:bg-[#e99a18] disabled:cursor-not-allowed disabled:opacity-55"
            aria-label="Search location"
          >
            {isSearching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </button>
        </div>

        {suggestionsOpen && searchQuery.trim().length >= 2 ? (
          <div className="border-t border-slate-100 bg-white">
            {isLoadingSuggestions ? (
              <div className="flex items-center gap-2 px-4 py-3 text-xs font-black text-[#60728D]">
                <Loader2 className="h-4 w-4 animate-spin text-[#F5A623]" />
                Searching places...
              </div>
            ) : suggestions.length > 0 ? (
              <div className="max-h-64 overflow-y-auto p-2">
                {suggestions.map((place) => (
                  <button
                    key={place.place_id}
                    type="button"
                    onClick={() => onPickSuggestion(place)}
                    className="flex w-full items-start gap-3 rounded-2xl px-3 py-2.5 text-start transition hover:bg-[#F8FAFC]"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#F5A623]">
                      <MapPin className="h-4 w-4" />
                    </span>

                    <span className="min-w-0">
                      <span className="block truncate text-sm font-black text-[#071527]">
                        {formatPlaceTitle(place)}
                      </span>

                      <span className="mt-0.5 line-clamp-2 text-xs font-semibold leading-5 text-[#60728D]">
                        {formatPlaceSubtitle(place)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-start gap-3 px-4 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-[#F5A623]">
                  <AlertCircle className="h-4 w-4" />
                </span>

                <div>
                  <p className="text-xs font-black text-[#071527]">
                    No matching places found
                  </p>

                  <p className="mt-1 text-[11px] font-semibold leading-5 text-[#60728D]">
                    Try adding the city or country. Example: Mecca Saudi Arabia,
                    Dubai UAE, or Al Mezzeh Damascus.
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>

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
      ) : null}
    </div>
  );
}

function RouteMapEvents({
  startPoint,
  endPoint,
  onStartPointChange,
  onEndPointChange,
}: {
  startPoint: RoutePoint | null;
  endPoint: RoutePoint | null;
  onStartPointChange: (point: RoutePoint) => void;
  onEndPointChange: (point: RoutePoint) => void;
}) {
  useMapEvents({
    click(event) {
      const nextPoint = {
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      };

      const originalEvent = event.originalEvent;
      const isEndPointClick = originalEvent.ctrlKey || originalEvent.metaKey;

      // Ctrl / Cmd + click يحدد النهاية فقط إذا ما كانت محددة
      if (isEndPointClick) {
        if (!endPoint) {
          onEndPointChange(nextPoint);
        }

        return;
      }

      // أول click عادي يحدد البداية فقط إذا ما كانت محددة
      if (!startPoint) {
        onStartPointChange(nextPoint);
      }

      // بعد تحديد البداية، أي click عادي ما يغيرها
    },
  });

  return null;
}

function SearchFocus({
  searchResult,
}: {
  searchResult: MapSearchResult | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!searchResult) return;

    if (searchResult.boundingBox) {
      map.fitBounds(searchResult.boundingBox, {
        padding: [80, 80],
        maxZoom: searchResult.zoom ?? 15,
      });

      return;
    }

    map.flyTo(
      [searchResult.latitude, searchResult.longitude],
      searchResult.zoom ?? 15,
      {
        animate: true,
        duration: 1.1,
      },
    );
  }, [map, searchResult]);

  return null;
}

function RouteFocus({
  startPoint,
  endPoint,
}: {
  startPoint: RoutePoint | null;
  endPoint: RoutePoint | null;
}) {
  const map = useMap();

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => window.clearTimeout(timeout);
  }, [map]);

  useEffect(() => {
    if (startPoint && endPoint) {
      const bounds = L.latLngBounds([
        [startPoint.latitude, startPoint.longitude],
        [endPoint.latitude, endPoint.longitude],
      ]);

      map.fitBounds(bounds, {
        padding: [80, 80],
        maxZoom: 15,
      });

      return;
    }

    const point = startPoint || endPoint;

    if (!point) return;

    map.flyTo([point.latitude, point.longitude], 15, {
      animate: true,
      duration: 1.1,
    });
  }, [endPoint, map, startPoint]);

  return null;
}

function MapZoomControls() {
  const map = useMap();

  return (
    <div className="absolute right-4 top-4 z-[500] flex flex-col overflow-hidden rounded-full border border-white/70 bg-white/95 shadow-xl shadow-[#071527]/12 backdrop-blur-2xl">
      <button
        type="button"
        onClick={() => map.zoomIn()}
        className="flex h-12 w-12 items-center justify-center text-xl font-black text-[#122B4E] transition hover:bg-[#F5A623]/12"
        aria-label="Zoom in"
      >
        +
      </button>

      <div className="h-px bg-slate-100" />

      <button
        type="button"
        onClick={() => map.zoomOut()}
        className="flex h-12 w-12 items-center justify-center text-xl font-black text-[#122B4E] transition hover:bg-[#F5A623]/12"
        aria-label="Zoom out"
      >
        −
      </button>
    </div>
  );
}

function RouteInfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[#F8FAFC] px-3 py-2">
      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#7B8EA8]">
        {label}
      </p>

      <p className="mt-1 truncate text-xs font-black text-[#122B4E]">{value}</p>
    </div>
  );
}

function generatePointsBetween(
  start: RoutePoint,
  end: RoutePoint,
  count: number,
) {
  if (count <= 1) return [start];

  return Array.from({ length: count }, (_, index) => {
    const ratio = index / (count - 1);

    return {
      latitude: start.latitude + (end.latitude - start.latitude) * ratio,
      longitude: start.longitude + (end.longitude - start.longitude) * ratio,
    };
  });
}

function getDistanceKm(start: RoutePoint, end: RoutePoint) {
  const earthRadiusKm = 6371;

  const dLat = toRadians(end.latitude - start.latitude);
  const dLng = toRadians(end.longitude - start.longitude);

  const startLat = toRadians(start.latitude);
  const endLat = toRadians(end.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(startLat) *
      Math.cos(endLat) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusKm * c;
}

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}
