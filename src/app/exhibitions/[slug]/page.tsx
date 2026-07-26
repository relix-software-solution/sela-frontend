"use client";

import type React from "react";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Filter,
  Grid2X2,
  Info,
  Landmark,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  MousePointer2,
  Move,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Tent,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";
import type {
  ExhibitionBooth,
  ExhibitionBoothSetupOption,
  ExhibitionSector,
} from "@/types/exhibition";
import type {
  CustomerCompanyScope,
  CustomerSector,
} from "@/types/exhibition-booking";
import { usePublicExhibitionQuery } from "@/features/exhibitions/public-exhibitions.hooks";
import {
  getPublicExhibitionMapDownloadUrl,
  getPublicExhibitionMapPdfUrl,
} from "@/features/exhibitions/public-exhibitions.api";
import { useCreateCustomerExhibitionBookingMutation } from "@/features/exhibitions/exhibition-bookings.hooks";
import { useCustomerAuthStore } from "@/stores/customer-auth.store";

type BoothStatusFilter = "ALL" | "AVAILABLE" | "BOOKED" | "UNAVAILABLE";

type SectorWithColor = ExhibitionSector & {
  color?: string | null;
};

type Pan = {
  x: number;
  y: number;
};

type PanState = {
  startClientX: number;
  startClientY: number;
  startPanX: number;
  startPanY: number;
};

type BookingPriceSummary = {
  basePrice: number;
  setupPrice: number | null;
  totalPrice: number | null;
  requiresQuote: boolean;
};

const sectorColorPalette = [
  "#F5A623",
  "#38BDF8",
  "#22C55E",
  "#A855F7",
  "#EF4444",
  "#14B8A6",
  "#F97316",
  "#2D4F7F",
];

const zoomStep = 0.12;
const maxZoom = 3;

export default function PublicExhibitionDetailsPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const mapSectionRef = useRef<HTMLElement | null>(null);
  const mapShellRef = useRef<HTMLDivElement | null>(null);
  const panStateRef = useRef<PanState | null>(null);

  const exhibitionQuery = usePublicExhibitionQuery(slug);
  const exhibition = exhibitionQuery.data;

  const booths = exhibition?.booths ?? [];
  const sectors = exhibition?.sectors ?? [];

  const [selectedBoothId, setSelectedBoothId] = useState<string | null>(null);
  const [bookingBooth, setBookingBooth] = useState<ExhibitionBooth | null>(
    null,
  );

  const [sectorId, setSectorId] = useState("ALL");
  const [status, setStatus] = useState<BoothStatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [showUnavailable, setShowUnavailable] = useState(true);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Pan>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [legendCollapsed, setLegendCollapsed] = useState(false);
  const [filtersCollapsed, setFiltersCollapsed] = useState(false);
  const [infoCollapsed, setInfoCollapsed] = useState(true);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const heroImageUrl = exhibition?.heroImageUrl;
  const secondHeroImageUrl = exhibition?.secondaryHeroImageUrl;

  const sectorColorMap = useMemo(() => {
    const map = new Map<string, string>();

    sectors.forEach((sector, index) => {
      const sectorWithColor = sector as SectorWithColor;
      const key = sector.id || sector.title;

      map.set(
        key,
        sectorWithColor.color ||
          sectorColorPalette[index % sectorColorPalette.length],
      );
    });

    return map;
  }, [sectors]);

  const matchedBooths = useMemo(() => {
    const value = search.trim().toLowerCase();

    return booths.filter((booth) => {
      const normalizedStatus = normalizeStatus(booth.status);

      const matchesSector =
        sectorId === "ALL" ||
        booth.sectorId === sectorId ||
        booth.sector?.id === sectorId ||
        booth.sector?.title === sectorId;

      const matchesStatus = status === "ALL" || normalizedStatus === status;

      const matchesAvailability =
        showUnavailable || normalizedStatus === "AVAILABLE";

      const matchesSearch =
        !value ||
        [
          booth.code,
          booth.title,
          booth.description,
          booth.sector?.title,
          booth.area,
        ]
          .filter(Boolean)
          .some((item) => item?.toLowerCase().includes(value));

      return (
        matchesSector && matchesStatus && matchesAvailability && matchesSearch
      );
    });
  }, [booths, search, sectorId, showUnavailable, status]);

  const matchedBoothIds = useMemo(() => {
    return new Set(matchedBooths.map((booth) => booth.id));
  }, [matchedBooths]);

  const selectedBooth =
    booths.find((booth) => booth.id === selectedBoothId) ?? null;

  const availableCount = booths.filter(
    (booth) => normalizeStatus(booth.status) === "AVAILABLE",
  ).length;

  const bookedCount = booths.filter(
    (booth) => normalizeStatus(booth.status) === "BOOKED",
  ).length;

  const unavailableCount = booths.filter(
    (booth) => normalizeStatus(booth.status) === "UNAVAILABLE",
  ).length;

  function resetFilters() {
    setSearch("");
    setSectorId("ALL");
    setStatus("ALL");
    setShowUnavailable(true);
  }

  function resetMapView() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function zoomIn() {
    setZoom((value) => roundZoom(Math.min(maxZoom, value + zoomStep)));
  }

  function zoomOut() {
    setZoom((value) => {
      const next = roundZoom(Math.max(1, value - zoomStep));

      if (next <= 1) {
        setPan({ x: 0, y: 0 });
      }

      return next;
    });
  }

  async function toggleFullscreen() {
    const element = mapShellRef.current;

    if (!element) return;

    try {
      if (!document.fullscreenElement) {
        await element.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      toast.error("Could not toggle fullscreen");
    }
  }

  function scrollToMap() {
    mapSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function handleSelectBooth(id: string) {
    setSelectedBoothId(id);
  }

  function handleOpenBooking(booth: ExhibitionBooth) {
    setBookingBooth(booth);
    setSelectedBoothId(null);
  }

  function handleMapPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    if (zoom <= 1) return;

    panStateRef.current = {
      startClientX: event.clientX,
      startClientY: event.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
    };

    setIsPanning(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleMapPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const state = panStateRef.current;

    if (!state) return;

    setPan({
      x: state.startPanX + event.clientX - state.startClientX,
      y: state.startPanY + event.clientY - state.startClientY,
    });
  }

  function handleMapPointerUp() {
    panStateRef.current = null;
    setIsPanning(false);
  }

  if (exhibitionQuery.isLoading) {
    return (
      <main className="min-h-screen bg-[#F3F6FA]">
        <div className="px-4 pt-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-white/90 shadow-sm backdrop-blur-xl">
            <PublicNavbar />
          </div>
        </div>

        <div className="flex min-h-[70vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#122B4E]" />
        </div>

        <PublicFooter />
      </main>
    );
  }

  if (exhibitionQuery.isError || !exhibition) {
    return (
      <main className="min-h-screen bg-[#F3F6FA]">
        <div className="px-4 pt-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-white/90 shadow-sm backdrop-blur-xl">
            <PublicNavbar />
          </div>
        </div>

        <div className="mx-auto flex min-h-[70vh] max-w-7xl items-center justify-center px-4 text-center">
          <div>
            <Tent className="mx-auto h-12 w-12 text-[#F5A623]" />

            <h1 className="mt-4 text-2xl font-black text-[#071527]">
              Exhibition not found
            </h1>

            <Link
              href="/exhibitions"
              className="mt-5 inline-flex rounded-2xl bg-[#122B4E] px-5 py-3 text-sm font-black text-white"
            >
              Back to exhibitions
            </Link>
          </div>
        </div>

        <PublicFooter />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F3F6FA]">
      <BoothDetailsPopup
        open={Boolean(selectedBooth)}
        booth={selectedBooth}
        sectorColorMap={sectorColorMap}
        exhibitionTitle={exhibition.title}
        onClose={() => setSelectedBoothId(null)}
        onBook={handleOpenBooking}
      />

      <BookingModal
        open={Boolean(bookingBooth)}
        booth={bookingBooth}
        exhibitionId={exhibition.id}
        exhibitionTitle={exhibition.title}
        onClose={() => setBookingBooth(null)}
      />

      <section className="relative px-4 pt-32 sm:px-6 lg:px-8">
        <BackgroundDecor />

        <div className="relative mx-auto max-w-7xl">
          <div className="relative overflow-hidden rounded-[2.75rem] bg-[#071527] shadow-[0_30px_100px_rgba(7,21,39,0.22)]">
            {secondHeroImageUrl ? (
              <img
                src={secondHeroImageUrl}
                alt={exhibition.title}
                className="absolute inset-0 h-full w-full object-cover opacity-70"
                draggable={false}
              />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(245,166,35,0.35),transparent_35%),radial-gradient(circle_at_80%_0%,rgba(56,189,248,0.22),transparent_35%),linear-gradient(135deg,#071527,#122B4E)]" />
            )}

            <div className="absolute inset-0 bg-gradient-to-br from-[#071527]/92 via-[#071527]/72 to-[#F5A623]/30" />
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#071527] to-transparent" />

            <PublicNavbar />

            <div className="relative z-20 px-5 pb-24 pt-4 sm:px-7 sm:pb-28 lg:px-10 lg:pb-32">
              <Link
                href="/exhibitions"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-black text-white backdrop-blur-xl transition hover:bg-white hover:text-[#122B4E]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to exhibitions
              </Link>

              <div className="mt-6 max-w-5xl">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="orange">
                    <Sparkles className="h-3.5 w-3.5" />
                    Interactive booking map
                  </Badge>

                  <Badge tone="green">{availableCount} available</Badge>
                  <Badge tone="navy">{booths.length} booths</Badge>

                  {bookedCount > 0 && (
                    <Badge tone="slate">{bookedCount} booked</Badge>
                  )}

                  {unavailableCount > 0 && (
                    <Badge tone="slate">{unavailableCount} unavailable</Badge>
                  )}
                </div>

                <h1 className="mt-5 max-w-5xl text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-7xl">
                  {exhibition.title}
                </h1>

                <p className="mt-5 max-w-3xl text-sm font-semibold leading-7 text-white/75 sm:text-base lg:text-lg lg:leading-8">
                  {exhibition.subtitle ||
                    "Choose a sector, explore the interactive map, select your booth, and send a booking request directly."}
                </p>

                <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <HeroInfo
                    icon={<Landmark />}
                    label="Venue"
                    value={exhibition.venueName || "—"}
                  />

                  <HeroInfo
                    icon={<MapPin />}
                    label="Location"
                    value={
                      [exhibition.city, exhibition.province]
                        .filter(Boolean)
                        .join(", ") || "—"
                    }
                  />

                  <HeroInfo
                    icon={<CalendarDays />}
                    label="Dates"
                    value={`${formatDate(exhibition.startsAt)} → ${formatDate(
                      exhibition.endsAt,
                    )}`}
                  />

                  <HeroInfo
                    icon={<Users />}
                    label="Booths"
                    value={`${availableCount} available / ${booths.length} total`}
                  />
                </div>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <button
                    type="button"
                    onClick={scrollToMap}
                    className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-[#F5A623] px-6 text-sm font-black text-[#071527] shadow-lg shadow-[#F5A623]/20 transition hover:scale-[1.02]"
                  >
                    <MousePointer2 className="h-4 w-4" />
                    Explore booths
                  </button>

                  {(exhibition.mapImageUrl || exhibition.mapPdfUrl) && (
                    <a
                      href={getPublicExhibitionMapDownloadUrl(slug)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-6 text-sm font-black text-white backdrop-blur-xl transition hover:bg-white hover:text-[#122B4E]"
                    >
                      <Download className="h-4 w-4" />
                      Download map
                    </a>
                  )}

                  {exhibition.mapPdfUrl && (
                    <a
                      href={getPublicExhibitionMapPdfUrl(slug)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-6 text-sm font-black text-white backdrop-blur-xl transition hover:bg-white hover:text-[#122B4E]"
                    >
                      <Download className="h-4 w-4" />
                      Open PDF
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        ref={mapSectionRef}
        className="relative z-20 -mt-16 px-4 pb-16 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="rounded-[2.5rem] border border-white/80 bg-[#F8FBFF]/95 p-4 shadow-[0_24px_70px_rgba(7,21,39,0.10)] backdrop-blur-xl sm:p-5 lg:p-6">
            <div className="mb-5 flex flex-col gap-3 px-1 pt-1">
              <p className="text-sm font-black uppercase tracking-[0.24em] text-[#F5A623]">
                Interactive floor plan
              </p>

              <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="text-3xl font-black tracking-tight text-[#071527] sm:text-4xl">
                    Select your booth from the map
                  </h2>

                  <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-[#5F7693]">
                    Use filters, zoom, drag the map, open fullscreen, and click
                    any booth to view pricing and request a reservation.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <SmallStat
                    label="Matching"
                    value={String(matchedBooths.length)}
                  />
                  <SmallStat
                    label="Total booths"
                    value={String(booths.length)}
                  />
                  <SmallStat label="Available" value={String(availableCount)} />
                </div>
              </div>
            </div>

            <div className="grid gap-5 2xl:grid-cols-[390px_minmax(0,1fr)] 2xl:items-start">
              <aside className="space-y-5 2xl:sticky 2xl:top-6 2xl:h-fit">
                <CollapsibleCard
                  title="Filters"
                  subtitle={`${matchedBooths.length} matching of ${booths.length} booths`}
                  icon={<Filter className="h-5 w-5" />}
                  collapsed={filtersCollapsed}
                  onToggle={() => setFiltersCollapsed((current) => !current)}
                >
                  <FiltersPanel
                    search={search}
                    setSearch={setSearch}
                    status={status}
                    setStatus={setStatus}
                    sectors={sectors}
                    booths={booths}
                    sectorId={sectorId}
                    sectorColorMap={sectorColorMap}
                    setSectorId={setSectorId}
                    showUnavailable={showUnavailable}
                    setShowUnavailable={setShowUnavailable}
                    matchedCount={matchedBooths.length}
                    totalCount={booths.length}
                    onReset={resetFilters}
                  />
                </CollapsibleCard>

                <CollapsibleCard
                  title="Exhibition info"
                  subtitle="Venue, dates and quick data"
                  icon={<Info className="h-5 w-5" />}
                  collapsed={infoCollapsed}
                  onToggle={() => setInfoCollapsed((current) => !current)}
                >
                  <ExhibitionInfo
                    venue={exhibition.venueName}
                    city={exhibition.city}
                    province={exhibition.province}
                    startsAt={exhibition.startsAt}
                    endsAt={exhibition.endsAt}
                    totalBooths={booths.length}
                    availableBooths={availableCount}
                  />
                </CollapsibleCard>
              </aside>

              <section
                ref={mapShellRef}
                className="overflow-hidden rounded-[2.25rem] border border-white/80 bg-white p-3 shadow-[0_28px_90px_rgba(7,21,39,0.12)] fullscreen:rounded-none fullscreen:border-0 fullscreen:p-3"
              >
                <div className="mb-3 flex flex-col gap-3 rounded-[1.5rem] bg-[#F8FAFC] px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
                      <MousePointer2 className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="text-sm font-black text-[#071527]">
                        Click a booth on the map
                      </p>

                      <p className="text-xs font-semibold text-[#5F7693]">
                        {matchedBooths.length} matching ·{" "}
                        {booths.length - matchedBooths.length} dimmed · drag to
                        pan
                      </p>
                    </div>
                  </div>

                  <MapToolbar
                    zoom={zoom}
                    isFullscreen={isFullscreen}
                    onZoomIn={zoomIn}
                    onZoomOut={zoomOut}
                    onReset={resetMapView}
                    onFullscreen={() => void toggleFullscreen()}
                  />
                </div>

                {exhibition.mapImageUrl ? (
                  <PublicMapPreview
                    title={exhibition.title}
                    mapImageUrl={exhibition.mapImageUrl}
                    booths={booths}
                    matchedBoothIds={matchedBoothIds}
                    selectedBoothId={selectedBooth?.id ?? null}
                    sectorColorMap={sectorColorMap}
                    sectors={sectors}
                    zoom={zoom}
                    pan={pan}
                    isPanning={isPanning}
                    legendCollapsed={legendCollapsed}
                    onToggleLegend={() =>
                      setLegendCollapsed((current) => !current)
                    }
                    onSelect={handleSelectBooth}
                    onPointerDown={handleMapPointerDown}
                    onPointerMove={handleMapPointerMove}
                    onPointerUp={handleMapPointerUp}
                  />
                ) : (
                  <div className="flex min-h-[620px] items-center justify-center rounded-[1.75rem] bg-[#071527] px-6 text-center">
                    <div>
                      <Landmark className="mx-auto h-10 w-10 text-[#F5A623]" />

                      <h3 className="mt-4 text-xl font-black text-white">
                        Map preview unavailable
                      </h3>

                      <p className="mt-2 text-sm font-semibold text-white/60">
                        Download the map PDF if available.
                      </p>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}

function FiltersPanel({
  search,
  setSearch,
  status,
  setStatus,
  sectors,
  booths,
  sectorId,
  sectorColorMap,
  setSectorId,
  showUnavailable,
  setShowUnavailable,
  matchedCount,
  totalCount,
  onReset,
}: {
  search: string;
  setSearch: (value: string) => void;
  status: BoothStatusFilter;
  setStatus: (value: BoothStatusFilter) => void;
  sectors: ExhibitionSector[];
  booths: ExhibitionBooth[];
  sectorId: string;
  sectorColorMap: Map<string, string>;
  setSectorId: (id: string) => void;
  showUnavailable: boolean;
  setShowUnavailable: React.Dispatch<React.SetStateAction<boolean>>;
  matchedCount: number;
  totalCount: number;
  onReset: () => void;
}) {
  return (
    <div className="space-y-5">
      <SearchBox search={search} setSearch={setSearch} />

      <div>
        <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-[#7B8EA8]">
          Status
        </p>

        <div className="grid grid-cols-2 gap-2">
          <StatusButton
            active={status === "ALL"}
            onClick={() => setStatus("ALL")}
          >
            All
          </StatusButton>

          <StatusButton
            active={status === "AVAILABLE"}
            onClick={() => setStatus("AVAILABLE")}
          >
            Available
          </StatusButton>

          <StatusButton
            active={status === "BOOKED"}
            onClick={() => setStatus("BOOKED")}
          >
            Booked
          </StatusButton>

          <StatusButton
            active={status === "UNAVAILABLE"}
            onClick={() => setStatus("UNAVAILABLE")}
          >
            Unavailable
          </StatusButton>
        </div>
      </div>

      <div>
        <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-[#7B8EA8]">
          Sectors
        </p>

        <SectorChipsVertical
          sectors={sectors}
          booths={booths}
          sectorId={sectorId}
          sectorColorMap={sectorColorMap}
          onSelectSector={setSectorId}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <SmallStat label="Shown" value={String(matchedCount)} />
        <SmallStat label="Total" value={String(totalCount)} />
      </div>

      <button
        type="button"
        onClick={() => setShowUnavailable((current) => !current)}
        className={`h-12 w-full rounded-2xl px-4 text-sm font-black transition ${
          showUnavailable
            ? "bg-[#122B4E] text-white"
            : "bg-[#F4F7FB] text-[#122B4E]"
        }`}
      >
        {showUnavailable ? "Showing unavailable" : "Available only"}
      </button>

      <button
        type="button"
        onClick={onReset}
        className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-[#122B4E] transition hover:border-[#F5A623]"
      >
        Clear filters
      </button>
    </div>
  );
}

function PublicMapPreview({
  title,
  mapImageUrl,
  booths,
  matchedBoothIds,
  selectedBoothId,
  sectorColorMap,
  sectors,
  zoom,
  pan,
  isPanning,
  legendCollapsed,
  onToggleLegend,
  onSelect,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: {
  title: string;
  mapImageUrl: string;
  booths: ExhibitionBooth[];
  matchedBoothIds: Set<string>;
  selectedBoothId: string | null;
  sectorColorMap: Map<string, string>;
  sectors: ExhibitionSector[];
  zoom: number;
  pan: Pan;
  isPanning: boolean;
  legendCollapsed: boolean;
  onToggleLegend: () => void;
  onSelect: (id: string) => void;
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
}) {
  const rectangleBooths = booths.filter(
    (booth) => normalizeShape(booth.shape) !== "POLYGON",
  );

  const polygonBooths = booths.filter(
    (booth) => normalizeShape(booth.shape) === "POLYGON",
  );

  return (
    <div
      className={`relative min-h-[620px] overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white fullscreen:h-[calc(100vh-96px)] ${
        isPanning ? "cursor-grabbing" : "cursor-grab"
      }`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <FloatingLegend
        sectors={sectors}
        sectorColorMap={sectorColorMap}
        collapsed={legendCollapsed}
        onToggle={onToggleLegend}
      />

      <div className="absolute right-4 top-4 z-30 hidden rounded-2xl border border-white/80 bg-white/90 px-3 py-2 text-xs font-black text-[#122B4E] shadow-lg backdrop-blur-xl sm:flex sm:items-center sm:gap-2">
        <Move className="h-4 w-4" />
        Drag map · use + / - to zoom
      </div>

      <div
        className="relative w-full min-w-[760px] origin-top-left select-none transition-transform duration-150"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: "top left",
        }}
      >
        <img
          src={mapImageUrl}
          alt={title}
          className="block h-auto w-full select-none"
          draggable={false}
        />

        <div className="absolute inset-0">
          {rectangleBooths.map((booth) => (
            <PublicRectangleBooth
              key={booth.id}
              booth={booth}
              selected={selectedBoothId === booth.id}
              dimmed={!matchedBoothIds.has(booth.id)}
              color={getBoothVisualColor(booth, sectorColorMap)}
              onSelect={() => onSelect(booth.id)}
            />
          ))}

          <svg
            className="absolute inset-0 h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {polygonBooths.map((booth) => (
              <PublicPolygonBooth
                key={booth.id}
                booth={booth}
                selected={selectedBoothId === booth.id}
                dimmed={!matchedBoothIds.has(booth.id)}
                color={getBoothVisualColor(booth, sectorColorMap)}
                onSelect={() => onSelect(booth.id)}
              />
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}

function PublicRectangleBooth({
  booth,
  selected,
  dimmed,
  color,
  onSelect,
}: {
  booth: ExhibitionBooth;
  selected: boolean;
  dimmed: boolean;
  color: string;
  onSelect: () => void;
}) {
  const coordinates = booth.coordinates ?? [];

  if (coordinates.length < 2) return null;

  const topLeft = coordinates[0];
  const bottomRight = coordinates[1];

  const x = Math.min(topLeft.x, bottomRight.x);
  const y = Math.min(topLeft.y, bottomRight.y);
  const width = Math.abs(bottomRight.x - topLeft.x);
  const height = Math.abs(bottomRight.y - topLeft.y);

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      onPointerDown={(event) => event.stopPropagation()}
      className={`absolute z-10 flex items-center justify-center border text-[10px] font-black shadow-sm transition duration-200 hover:scale-[1.03] hover:brightness-105 ${
        selected
          ? "border-[#071527] ring-4 ring-[#071527]/20"
          : dimmed
            ? "border-slate-300"
            : "border-white/90"
      }`}
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: `${width}%`,
        height: `${height}%`,
        backgroundColor: dimmed ? "#E2E8F0" : color,
        color: dimmed ? "#64748B" : "#071527",
      }}
      title={`${booth.code} - ${booth.title}`}
    >
      <span className="truncate px-1">{booth.code}</span>
    </button>
  );
}

function PublicPolygonBooth({
  booth,
  selected,
  dimmed,
  color,
  onSelect,
}: {
  booth: ExhibitionBooth;
  selected: boolean;
  dimmed: boolean;
  color: string;
  onSelect: () => void;
}) {
  const points = booth.coordinates ?? [];

  if (points.length < 3) return null;

  const bounds = getBoundsFromCoordinates(points);

  return (
    <g>
      <polygon
        points={pointsToSvgPoints(points)}
        fill={dimmed ? "#E2E8F0" : color}
        stroke={selected ? "#071527" : dimmed ? "#CBD5E1" : "#ffffff"}
        strokeWidth={selected ? 0.42 : 0.18}
        vectorEffect="non-scaling-stroke"
        className="cursor-pointer transition hover:brightness-105"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
      />

      <text
        x={bounds.x + bounds.width / 2}
        y={bounds.y + bounds.height / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="2.15"
        fontWeight="900"
        fill={dimmed ? "#64748B" : "#071527"}
        pointerEvents="none"
      >
        {booth.code}
      </text>
    </g>
  );
}

function BoothDetailsPopup({
  open,
  booth,
  sectorColorMap,
  exhibitionTitle,
  onClose,
  onBook,
}: {
  open: boolean;
  booth: ExhibitionBooth | null;
  sectorColorMap: Map<string, string>;
  exhibitionTitle: string;
  onClose: () => void;
  onBook: (booth: ExhibitionBooth) => void;
}) {
  if (!open || !booth) return null;

  const available = normalizeStatus(booth.status) === "AVAILABLE";
  const color = getBoothVisualColor(booth, sectorColorMap);
  const setupOptions = getActiveSetupOptions(booth);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/55 backdrop-blur-md"
        aria-label="Close booth details"
      />

      <div className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-white/80 bg-white shadow-2xl shadow-[#071527]/25">
        <div className="relative bg-[#071527] p-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-white transition hover:bg-white hover:text-red-500"
            aria-label="Close popup"
          >
            <X className="h-5 w-5" />
          </button>

          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F5A623]">
            Booth details
          </p>

          <div className="mt-4 flex items-start justify-between gap-4 pr-12">
            <div>
              <h2 className="text-5xl font-black">{booth.code}</h2>

              <p className="mt-2 text-sm font-bold text-white/70">
                {booth.title || "Untitled booth"}
              </p>

              <p className="mt-1 text-xs font-semibold text-white/50">
                {exhibitionTitle}
              </p>
            </div>

            <span
              className="h-16 w-16 shrink-0 rounded-2xl border border-white/20 shadow-sm"
              style={{ backgroundColor: color }}
            />
          </div>
        </div>

        <div className="p-5">
          <div
            className={`mb-5 inline-flex rounded-full px-3 py-1 text-xs font-black uppercase tracking-wide ${
              available
                ? "bg-emerald-500/10 text-emerald-700"
                : "bg-red-500/10 text-red-600"
            }`}
          >
            {available ? "Available" : formatEnumLabel(booth.status)}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <PanelInfo
              label="Local booth"
              value={formatMoney(
                toMoneyNumber(booth.localPrice),
                booth.currency,
              )}
            />

            <PanelInfo
              label="International booth"
              value={formatMoney(
                toMoneyNumber(booth.internationalPrice),
                booth.currency,
              )}
            />

            <PanelInfo
              label="Setup options"
              value={
                setupOptions.length > 0
                  ? `${setupOptions.length} available`
                  : "Standard setup"
              }
            />

            <PanelInfo label="Area" value={booth.area || "—"} />

            <PanelInfo
              label="Sector"
              value={booth.sector?.title || "No sector"}
            />

            <PanelInfo
              label="Status"
              value={formatEnumLabel(booth.status || "AVAILABLE")}
            />
          </div>

          <SetupOptionsPreview booth={booth} />

          {booth.description && (
            <p className="mt-4 rounded-2xl bg-[#F8FAFC] p-4 text-sm font-semibold leading-6 text-[#5F7693]">
              {booth.description}
            </p>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]">
            <button
              type="button"
              disabled={!available}
              onClick={() => onBook(booth)}
              className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:bg-[#F5A623] hover:text-[#071527] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
            >
              <CheckCircle2 className="h-4 w-4" />
              {available ? "Reserve this booth" : "Not available"}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="h-12 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-[#122B4E] transition hover:border-[#F5A623]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SetupOptionsPreview({ booth }: { booth: ExhibitionBooth }) {
  const options = getActiveSetupOptions(booth);

  if (options.length === 0) {
    return (
      <div className="mt-5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
        <p className="text-sm font-black text-[#071527]">Standard setup</p>
        <p className="mt-1 text-xs font-semibold text-[#5F7693]">
          This booth currently uses its standard legacy setup price.
        </p>
        <p className="mt-3 text-sm font-black text-[#122B4E]">
          {formatMoney(toMoneyNumber(booth.setupPrice), booth.currency)}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-5">
      <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-[#7B8EA8]">
        Setup packages
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <div
            key={option.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
          >
            {option.imageUrl && (
              <img
                src={option.imageUrl}
                alt={option.title}
                className="h-32 w-full object-cover"
              />
            )}

            <div className="p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-black text-[#071527]">{option.title}</p>

                {option.isDefault && (
                  <span className="rounded-full bg-[#F5A623]/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-[#A86600]">
                    Default
                  </span>
                )}
              </div>

              {option.description && (
                <p className="mt-2 line-clamp-3 text-xs font-semibold leading-5 text-[#5F7693]">
                  {option.description}
                </p>
              )}

              {option.pricingMode === "CONTACT" ? (
                <p className="mt-3 text-sm font-black text-[#F59E0B]">
                  Contact for price
                </p>
              ) : (
                <div className="mt-3 space-y-1 text-xs font-bold text-[#122B4E]">
                  <p>
                    Local:{" "}
                    {formatMoney(
                      toMoneyNumber(option.localPrice),
                      booth.currency,
                    )}
                  </p>
                  <p>
                    International:{" "}
                    {formatMoney(
                      toMoneyNumber(option.internationalPrice),
                      booth.currency,
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BookingModal({
  open,
  booth,
  exhibitionId,
  exhibitionTitle,
  onClose,
}: {
  open: boolean;
  booth: ExhibitionBooth | null;
  exhibitionId: string;
  exhibitionTitle: string;
  onClose: () => void;
}) {
  const createBookingMutation = useCreateCustomerExhibitionBookingMutation();

  const customerAccessToken = useCustomerAuthStore(
    (state) => state.accessToken,
  );

  const [customerCompany, setCustomerCompany] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [customerCompanyScope, setCustomerCompanyScope] =
    useState<CustomerCompanyScope>("LOCAL");
  const [customerSector, setCustomerSector] =
    useState<CustomerSector>("PRIVATE");
  const [selectedSetupOptionId, setSelectedSetupOptionId] = useState<
    string | null
  >(null);

  const activeSetupOptions = useMemo(
    () => getActiveSetupOptions(booth),
    [booth],
  );

  useEffect(() => {
    if (!open || !booth) {
      return;
    }

    const defaultOption =
      activeSetupOptions.find((option) => option.isDefault) ??
      activeSetupOptions[0] ??
      null;

    setSelectedSetupOptionId(defaultOption?.id ?? null);
  }, [activeSetupOptions, booth, open]);

  const selectedSetupOption = useMemo(
    () =>
      activeSetupOptions.find(
        (option) => option.id === selectedSetupOptionId,
      ) ?? null,
    [activeSetupOptions, selectedSetupOptionId],
  );

  const priceSummary = useMemo(
    () =>
      getBookingPriceSummary(booth, customerCompanyScope, selectedSetupOption),
    [booth, customerCompanyScope, selectedSetupOption],
  );

  const isPending = createBookingMutation.isPending;

  if (!open || !booth) return null;

  async function handleSubmit() {
    if (!booth) return;

    if (!customerAccessToken) {
      toast.error("Please login as a customer before booking a booth");
      return;
    }

    if (!customerCompany.trim()) {
      toast.error("Company name is required");
      return;
    }

    if (activeSetupOptions.length > 0 && !selectedSetupOption) {
      toast.error("Please select a booth setup option");
      return;
    }

    try {
      await createBookingMutation.mutateAsync({
        exhibitionId,
        payload: {
          items: [
            {
              boothId: booth.id,
              ...(selectedSetupOption
                ? { setupOptionId: selectedSetupOption.id }
                : {}),
            },
          ],
          customerCompany: customerCompany.trim(),
          customerNotes: customerNotes.trim() || undefined,
          customerCompanyScope,
          customerSector,
        },
      });

      setCustomerCompany("");
      setCustomerNotes("");
      setCustomerCompanyScope("LOCAL");
      setCustomerSector("PRIVATE");
      setSelectedSetupOptionId(null);

      onClose();
    } catch {
      // Error toast is handled inside the mutation hook.
    }
  }

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        onClick={onClose}
        disabled={isPending}
        className="absolute inset-0 bg-[#071527]/60 backdrop-blur-md disabled:cursor-not-allowed"
        aria-label="Close booking modal"
      />

      <div className="relative z-10 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[2.25rem] border border-white/80 bg-white shadow-2xl shadow-[#071527]/25">
        <div className="sticky top-0 z-20 border-b border-slate-100 bg-[#F8FAFC] px-5 py-5">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-[#122B4E] shadow-sm transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <X className="h-5 w-5" />
          </button>

          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F5A623]">
            Booth booking request
          </p>

          <h2 className="mt-2 pr-12 text-2xl font-black text-[#071527]">
            {booth.code} — {booth.title}
          </h2>

          <p className="mt-2 text-sm font-semibold text-[#5F7693]">
            {exhibitionTitle}
          </p>
        </div>

        <div className="p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-black text-[#122B4E]">
                Company scope
              </span>

              <select
                value={customerCompanyScope}
                onChange={(event) =>
                  setCustomerCompanyScope(
                    event.target.value as CustomerCompanyScope,
                  )
                }
                disabled={isPending}
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="LOCAL">Local</option>
                <option value="INTERNATIONAL">International</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-black text-[#122B4E]">
                Sector
              </span>

              <select
                value={customerSector}
                onChange={(event) =>
                  setCustomerSector(event.target.value as CustomerSector)
                }
                disabled={isPending}
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="PRIVATE">Private</option>
                <option value="PUBLIC">Public</option>
              </select>
            </label>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <PanelInfo
              label="Booth base price"
              value={formatMoney(priceSummary.basePrice, booth.currency)}
            />

            <PanelInfo label="Area" value={booth.area || "—"} />
          </div>

          <div className="mt-6">
            <p className="text-sm font-black text-[#122B4E]">
              Choose a setup package
            </p>

            <p className="mt-1 text-xs font-semibold text-[#5F7693]">
              Setup pricing follows the selected company scope.
            </p>

            {activeSetupOptions.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {activeSetupOptions.map((option) => {
                  const selected = selectedSetupOptionId === option.id;
                  const scopePrice =
                    customerCompanyScope === "LOCAL"
                      ? option.localPrice
                      : option.internationalPrice;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={isPending}
                      onClick={() => setSelectedSetupOptionId(option.id)}
                      className={`overflow-hidden rounded-2xl border text-left transition ${
                        selected
                          ? "border-[#F5A623] bg-[#FFF8EA] ring-4 ring-[#F5A623]/10"
                          : "border-slate-200 bg-white hover:border-[#F5A623]/60"
                      } disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      {option.imageUrl && (
                        <img
                          src={option.imageUrl}
                          alt={option.title}
                          className="h-36 w-full object-cover"
                        />
                      )}

                      <div className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-black text-[#071527]">
                              {option.title}
                            </p>

                            {option.isDefault && (
                              <p className="mt-1 text-[10px] font-black uppercase tracking-wide text-[#A86600]">
                                Default option
                              </p>
                            )}
                          </div>

                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              selected
                                ? "border-[#F5A623] bg-[#F5A623]"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {selected && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#071527]" />
                            )}
                          </span>
                        </div>

                        {option.description && (
                          <p className="mt-2 line-clamp-3 text-xs font-semibold leading-5 text-[#5F7693]">
                            {option.description}
                          </p>
                        )}

                        {option.pricingMode === "CONTACT" ? (
                          <p className="mt-3 text-sm font-black text-[#F59E0B]">
                            Contact for price
                          </p>
                        ) : (
                          <p className="mt-3 text-sm font-black text-[#122B4E]">
                            {formatMoney(
                              toMoneyNumber(scopePrice),
                              booth.currency,
                            )}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-black text-[#071527]">Standard setup</p>
                    <p className="mt-1 text-xs font-semibold text-[#5F7693]">
                      This booth has no selectable setup packages yet.
                    </p>
                  </div>

                  <p className="text-sm font-black text-[#122B4E]">
                    {formatMoney(
                      toMoneyNumber(booth.setupPrice),
                      booth.currency,
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 rounded-[1.75rem] bg-[#071527] p-5 text-white">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F5A623]">
              Price summary
            </p>

            <div className="mt-4 space-y-3">
              <PriceSummaryRow
                label="Booth"
                value={formatMoney(priceSummary.basePrice, booth.currency)}
              />

              <PriceSummaryRow
                label="Setup"
                value={
                  priceSummary.requiresQuote
                    ? "Price on request"
                    : formatMoney(priceSummary.setupPrice ?? 0, booth.currency)
                }
              />

              <div className="border-t border-white/10 pt-3">
                <PriceSummaryRow
                  label={
                    priceSummary.requiresQuote
                      ? "Current subtotal"
                      : "Estimated total"
                  }
                  value={
                    priceSummary.requiresQuote
                      ? formatMoney(priceSummary.basePrice, booth.currency)
                      : formatMoney(
                          priceSummary.totalPrice ?? 0,
                          booth.currency,
                        )
                  }
                  emphasized
                />
              </div>
            </div>

            {priceSummary.requiresQuote && (
              <p className="mt-4 rounded-2xl bg-white/10 p-3 text-xs font-semibold leading-5 text-white/70">
                The partner will send a custom setup quote. You must accept that
                quote before the booking item can be approved.
              </p>
            )}
          </div>

          <label className="mt-5 block">
            <span className="mb-2 block text-sm font-black text-[#122B4E]">
              Company name
            </span>

            <input
              value={customerCompany}
              onChange={(event) => setCustomerCompany(event.target.value)}
              placeholder="Example: Acme LLC"
              disabled={isPending}
              className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </label>

          <label className="mt-4 block">
            <span className="mb-2 block text-sm font-black text-[#122B4E]">
              Notes
            </span>

            <textarea
              value={customerNotes}
              onChange={(event) => setCustomerNotes(event.target.value)}
              rows={4}
              placeholder="Tell us anything important about your request..."
              disabled={isPending}
              className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </label>

          <button
            type="button"
            disabled={
              isPending ||
              (activeSetupOptions.length > 0 && !selectedSetupOption)
            }
            onClick={() => void handleSubmit()}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:bg-[#F5A623] hover:text-[#071527] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Send booking request
          </button>
        </div>
      </div>
    </div>
  );
}

function PriceSummaryRow({
  label,
  value,
  emphasized = false,
}: {
  label: string;
  value: string;
  emphasized?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <p
        className={
          emphasized
            ? "text-sm font-black text-white"
            : "text-sm font-semibold text-white/60"
        }
      >
        {label}
      </p>

      <p
        className={
          emphasized
            ? "text-lg font-black text-[#F5A623]"
            : "text-sm font-black text-white"
        }
      >
        {value}
      </p>
    </div>
  );
}

function SectorChipsVertical({
  sectors,
  booths,
  sectorId,
  sectorColorMap,
  onSelectSector,
}: {
  sectors: ExhibitionSector[];
  booths: ExhibitionBooth[];
  sectorId: string;
  sectorColorMap: Map<string, string>;
  onSelectSector: (id: string) => void;
}) {
  return (
    <div className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
      <SectorChip
        active={sectorId === "ALL"}
        label="All sectors"
        count={booths.length}
        color="#122B4E"
        onClick={() => onSelectSector("ALL")}
      />

      {sectors.map((sector) => {
        const id = sector.id || sector.title;

        const count = booths.filter(
          (booth) =>
            booth.sectorId === sector.id ||
            booth.sector?.id === sector.id ||
            booth.sector?.title === sector.title,
        ).length;

        return (
          <SectorChip
            key={id}
            active={sectorId === id}
            label={sector.title}
            count={count}
            color={sectorColorMap.get(id) || "#F5A623"}
            onClick={() => onSelectSector(id)}
          />
        );
      })}
    </div>
  );
}

function SectorChip({
  active,
  label,
  count,
  color,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  color: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
        active
          ? "border-[#F5A623] bg-[#FFF8EA]"
          : "border-slate-200 bg-white hover:border-[#F5A623]/60"
      }`}
    >
      <span
        className="h-5 w-5 rounded-md border border-white shadow-sm"
        style={{ backgroundColor: color }}
      />

      <span className="min-w-0 flex-1 truncate text-sm font-black text-[#122B4E]">
        {label}
      </span>

      <span className="rounded-full bg-[#F4F7FB] px-2.5 py-1 text-xs font-black text-[#5F7693]">
        {count}
      </span>
    </button>
  );
}

function FloatingLegend({
  sectors,
  sectorColorMap,
  collapsed,
  onToggle,
}: {
  sectors: ExhibitionSector[];
  sectorColorMap: Map<string, string>;
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="absolute bottom-4 left-4 z-30 w-[280px] max-w-[calc(100%-2rem)] rounded-[1.5rem] border border-white/80 bg-white/90 p-3 shadow-[0_20px_60px_rgba(7,21,39,0.16)] backdrop-blur-xl">
      <button
        type="button"
        onClick={onToggle}
        onPointerDown={(event) => event.stopPropagation()}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#122B4E] text-white">
            <Grid2X2 className="h-4 w-4" />
          </span>

          <span>
            <span className="block text-sm font-black text-[#071527]">
              Color guide
            </span>
            <span className="block text-xs font-semibold text-[#5F7693]">
              Sectors and status
            </span>
          </span>
        </span>

        {collapsed ? (
          <ChevronUp className="h-4 w-4 text-[#122B4E]" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[#122B4E]" />
        )}
      </button>

      {!collapsed && (
        <div className="mt-3 max-h-[280px] space-y-3 overflow-y-auto pr-1">
          {sectors.map((sector) => {
            const id = sector.id || sector.title;

            return (
              <div key={id} className="flex items-center justify-between gap-3">
                <p className="line-clamp-1 text-xs font-bold text-[#122B4E]">
                  {sector.title}
                </p>

                <span
                  className="h-6 w-6 shrink-0 rounded-lg border border-white shadow-sm"
                  style={{
                    backgroundColor: sectorColorMap.get(id) || "#F5A623",
                  }}
                />
              </div>
            );
          })}

          <div className="border-t border-slate-100 pt-3">
            <LegendStatus label="Booked" color="#CBD5E1" />
            <LegendStatus label="Unavailable" color="#94A3B8" />
            <LegendStatus label="Dimmed by filters" color="#E2E8F0" />
          </div>
        </div>
      )}
    </div>
  );
}

function ExhibitionInfo({
  venue,
  city,
  province,
  startsAt,
  endsAt,
  totalBooths,
  availableBooths,
}: {
  venue?: string | null;
  city?: string | null;
  province?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  totalBooths: number;
  availableBooths: number;
}) {
  return (
    <div className="grid gap-2">
      <SmallInfo icon={<Landmark />} label="Venue" value={venue || "—"} />

      <SmallInfo
        icon={<MapPin />}
        label="Location"
        value={[city, province].filter(Boolean).join(", ") || "—"}
      />

      <SmallInfo
        icon={<CalendarDays />}
        label="Dates"
        value={`${formatDate(startsAt)} → ${formatDate(endsAt)}`}
      />

      <SmallInfo
        icon={<Users />}
        label="Booths"
        value={`${availableBooths} available / ${totalBooths} total`}
      />
    </div>
  );
}

function CollapsibleCard({
  title,
  subtitle,
  icon,
  collapsed,
  onToggle,
  children,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  collapsed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[2rem] border border-white/80 bg-white p-5 shadow-[0_24px_70px_rgba(7,21,39,0.10)]">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 text-left"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
            {icon}
          </span>

          <span className="min-w-0">
            <span className="block font-black text-[#071527]">{title}</span>
            <span className="mt-0.5 block text-sm font-semibold text-[#5F7693]">
              {subtitle}
            </span>
          </span>
        </span>

        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F7FB] text-[#122B4E]">
          {collapsed ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronUp className="h-4 w-4" />
          )}
        </span>
      </button>

      {!collapsed && <div className="mt-5">{children}</div>}
    </div>
  );
}

function SearchBox({
  search,
  setSearch,
}: {
  search: string;
  setSearch: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
      <Search className="h-5 w-5 shrink-0 text-[#7B8EA8]" />

      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search booth code, title, sector..."
        className="w-full bg-transparent text-sm font-bold text-[#071527] outline-none placeholder:text-[#7B8EA8]"
      />

      {search.trim() && (
        <button
          type="button"
          onClick={() => setSearch("")}
          className="rounded-xl bg-[#F4F7FB] px-3 py-1.5 text-xs font-black text-[#122B4E]"
        >
          Clear
        </button>
      )}
    </div>
  );
}

function StatusButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-12 rounded-2xl px-4 text-sm font-black transition ${
        active
          ? "bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/15"
          : "border border-slate-200 bg-white text-[#122B4E] hover:border-[#F5A623]"
      }`}
    >
      {children}
    </button>
  );
}

function MapToolbar({
  zoom,
  isFullscreen,
  onZoomIn,
  onZoomOut,
  onReset,
  onFullscreen,
}: {
  zoom: number;
  isFullscreen: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  onFullscreen: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#122B4E]/10 px-3 py-1.5 text-xs font-black text-[#122B4E]">
        <Filter className="h-3.5 w-3.5" />
        Live filters
      </span>

      <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={onZoomOut}
          className="flex h-8 w-8 items-center justify-center rounded-xl text-[#122B4E] transition hover:bg-[#F4F7FB]"
          aria-label="Zoom out"
        >
          <Minus className="h-4 w-4" />
        </button>

        <span className="min-w-12 text-center text-xs font-black text-[#122B4E]">
          {Math.round(zoom * 100)}%
        </span>

        <button
          type="button"
          onClick={onZoomIn}
          className="flex h-8 w-8 items-center justify-center rounded-xl text-[#122B4E] transition hover:bg-[#F4F7FB]"
          aria-label="Zoom in"
        >
          <Plus className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onReset}
          className="flex h-8 w-8 items-center justify-center rounded-xl text-[#122B4E] transition hover:bg-[#F4F7FB]"
          aria-label="Reset zoom"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onFullscreen}
          className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F4F7FB] text-[#122B4E] transition hover:bg-[#E8EEF6]"
          aria-label="Toggle fullscreen"
        >
          {isFullscreen ? (
            <Minimize2 className="h-4 w-4" />
          ) : (
            <Maximize2 className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}

function HeroInfo({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-3xl border border-white/15 bg-white/10 p-4 text-white shadow-lg shadow-black/10 backdrop-blur-xl">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 text-[#F5A623] [&>svg]:h-5 [&>svg]:w-5">
        {icon}
      </div>

      <p className="text-xs font-black uppercase tracking-[0.16em] text-white/45">
        {label}
      </p>

      <p className="mt-1 line-clamp-2 text-sm font-black text-white">{value}</p>
    </div>
  );
}

function Badge({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: "orange" | "green" | "navy" | "slate";
}) {
  const className =
    tone === "orange"
      ? "bg-[#F5A623] text-[#071527]"
      : tone === "green"
        ? "bg-emerald-400/15 text-emerald-100"
        : "bg-white/15 text-white";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${className}`}
    >
      {children}
    </span>
  );
}

function SmallStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white px-4 py-2 shadow-sm">
      <p className="text-xs font-black uppercase tracking-wide text-[#7B8EA8]">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-black text-[#122B4E]">{value}</p>
    </div>
  );
}

function LegendStatus({ label, color }: { label: string; color: string }) {
  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <p className="text-xs font-bold text-[#122B4E]">{label}</p>

      <span
        className="h-6 w-6 rounded-lg border border-white shadow-sm"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

function SmallInfo({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-[#F8FAFC] p-3">
      <div className="mt-0.5 text-[#F5A623] [&>svg]:h-4 [&>svg]:w-4">
        {icon}
      </div>

      <div>
        <p className="text-xs font-black uppercase tracking-wide text-[#7B8EA8]">
          {label}
        </p>

        <p className="mt-1 text-sm font-black text-[#122B4E]">{value}</p>
      </div>
    </div>
  );
}

function PanelInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F8FAFC] px-4 py-3">
      <p className="text-xs font-black uppercase tracking-wide text-[#7B8EA8]">
        {label}
      </p>

      <p className="text-sm font-black text-[#122B4E]">{value}</p>
    </div>
  );
}

function BackgroundDecor() {
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute left-1/2 top-0 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[#F5A623]/15 blur-[120px]" />
      <div className="absolute right-0 top-24 h-[420px] w-[420px] rounded-full bg-[#2D4F7F]/10 blur-[120px]" />
      <div className="absolute -left-32 top-40 h-[420px] w-[420px] rounded-full bg-[#122B4E]/10 blur-[120px]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(18,43,78,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(18,43,78,0.04)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(circle_at_top,black,transparent_75%)]" />
    </div>
  );
}

/* helpers */

function getActiveSetupOptions(
  booth?: ExhibitionBooth | null,
): ExhibitionBoothSetupOption[] {
  if (!booth?.setupOptions?.length) {
    return [];
  }

  return booth.setupOptions
    .filter((option) => option.isActive && !option.deletedAt)
    .sort((first, second) => {
      if (first.isDefault !== second.isDefault) {
        return first.isDefault ? -1 : 1;
      }

      return (first.sortOrder ?? 0) - (second.sortOrder ?? 0);
    });
}

function getBookingPriceSummary(
  booth: ExhibitionBooth | null,
  scope: CustomerCompanyScope,
  setupOption: ExhibitionBoothSetupOption | null,
): BookingPriceSummary {
  if (!booth) {
    return {
      basePrice: 0,
      setupPrice: 0,
      totalPrice: 0,
      requiresQuote: false,
    };
  }

  const basePrice =
    scope === "LOCAL"
      ? toMoneyNumber(booth.localPrice)
      : toMoneyNumber(booth.internationalPrice);

  const activeOptions = getActiveSetupOptions(booth);

  if (activeOptions.length === 0) {
    const legacySetupPrice = toMoneyNumber(booth.setupPrice);

    return {
      basePrice,
      setupPrice: legacySetupPrice,
      totalPrice: basePrice + legacySetupPrice,
      requiresQuote: false,
    };
  }

  if (!setupOption) {
    return {
      basePrice,
      setupPrice: null,
      totalPrice: null,
      requiresQuote: false,
    };
  }

  if (setupOption.pricingMode === "CONTACT") {
    return {
      basePrice,
      setupPrice: null,
      totalPrice: null,
      requiresQuote: true,
    };
  }

  const setupPrice =
    scope === "LOCAL"
      ? toMoneyNumber(setupOption.localPrice)
      : toMoneyNumber(setupOption.internationalPrice);

  return {
    basePrice,
    setupPrice,
    totalPrice: basePrice + setupPrice,
    requiresQuote: false,
  };
}

function toMoneyNumber(value?: string | number | null) {
  const parsed = Number(value ?? 0);

  return Number.isFinite(parsed) ? parsed : 0;
}

function formatMoney(value: number, currency?: string | null) {
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value)} ${currency || "USD"}`;
}

function getBoothVisualColor(
  booth: ExhibitionBooth,
  sectorColorMap: Map<string, string>,
) {
  const status = normalizeStatus(booth.status);

  if (status === "BOOKED") return "#CBD5E1";
  if (status === "UNAVAILABLE") return "#94A3B8";

  if (booth.sectorId && sectorColorMap.has(booth.sectorId)) {
    return sectorColorMap.get(booth.sectorId) as string;
  }

  if (booth.sector?.id && sectorColorMap.has(booth.sector.id)) {
    return sectorColorMap.get(booth.sector.id) as string;
  }

  if (booth.sector?.title && sectorColorMap.has(booth.sector.title)) {
    return sectorColorMap.get(booth.sector.title) as string;
  }

  return booth.color || "#F5A623";
}

function getBoundsFromCoordinates(
  coordinates: Array<{ x: number; y: number }>,
) {
  const xs = coordinates.map((point) => point.x);
  const ys = coordinates.map((point) => point.y);

  const minX = xs.length ? Math.min(...xs) : 0;
  const maxX = xs.length ? Math.max(...xs) : 0;
  const minY = ys.length ? Math.min(...ys) : 0;
  const maxY = ys.length ? Math.max(...ys) : 0;

  return {
    x: minX,
    y: minY,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY),
  };
}

function pointsToSvgPoints(points: Array<{ x: number; y: number }>) {
  return points.map((point) => `${point.x},${point.y}`).join(" ");
}

function normalizeStatus(status?: string | null) {
  return (status || "").toUpperCase();
}

function normalizeShape(shape?: string | null) {
  return (shape || "RECTANGLE").toUpperCase();
}

function formatEnumLabel(value?: string | null) {
  if (!value) return "—";

  return value
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}

function roundZoom(value: number) {
  return Math.round(value * 100) / 100;
}
