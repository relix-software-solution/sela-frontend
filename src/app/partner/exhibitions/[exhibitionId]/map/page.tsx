"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeDollarSign,
  CheckCircle2,
  CircleDollarSign,
  Copy,
  Download,
  Edit3,
  FileText,
  ImagePlus,
  Layers3,
  Loader2,
  Map,
  MousePointer2,
  Palette,
  Plus,
  RefreshCw,
  Ruler,
  Save,
  Settings2,
  Shapes,
  Square,
  Tags,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ServiceGuardLoader } from "@/components/auth/ServiceGuardLoader";
import { GlassCard } from "@/components/ui/GlassCard";
import { SelectField } from "@/components/ui/SelectField";
import { useRequireCompanyService } from "@/hooks/useRequireCompanyService";
import type {
  CreateExhibitionBoothPayload,
  CreateExhibitionSectorPayload,
  ExhibitionBooth,
  ExhibitionBoothShape,
  ExhibitionBoothStatus,
  ExhibitionCoordinate,
  ExhibitionSector,
  UpdateExhibitionBoothBulkItemPayload,
  UpdateExhibitionSectorPayload,
} from "@/types/exhibition";
import {
  useConfirmPartnerExhibitionMapMutation,
  useCreatePartnerExhibitionBoothsBulkMutation,
  useCreatePartnerExhibitionSectorMutation,
  useDeletePartnerExhibitionBoothMutation,
  useDeletePartnerExhibitionSectorMutation,
  usePartnerExhibitionQuery,
  usePartnerExhibitionSectorsQuery,
  useUpdatePartnerExhibitionBoothsBulkMutation,
  useUpdatePartnerExhibitionSectorMutation,
  useUploadPartnerExhibitionMapFilesMutation,
} from "@/features/exhibitions/partner-exhibitions.hooks";
import { getApiErrorMessage } from "@/lib/axios";
import { BoothSetupOptionsManager } from "@/features/exhibitions/components/BoothSetupOptionsManager";

type DraftBooth = {
  localId: string;
  savedId?: string;
  sectorId?: string | null;

  code: string;
  title: string;
  description: string;

  localPrice: string;
  internationalPrice: string;
  setupPrice: string;
  currency: string;
  status: ExhibitionBoothStatus;

  shape: ExhibitionBoothShape;
  coordinates: ExhibitionCoordinate[];

  effectiveColor?: string | null;
  area: string;

  x: number;
  y: number;
  width: number;
  height: number;

  rotation: number;
};

type DragMode = "move" | "resize" | "polygon-point";

type DragState = {
  mode: DragMode;
  localId: string;
  pointIndex?: number;

  startClientX: number;
  startClientY: number;

  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;

  startCoordinates: ExhibitionCoordinate[];

  mapWidth: number;
  mapHeight: number;
};

type DeleteTarget = {
  booth: DraftBooth;
  isSaved: boolean;
};

const boothStatusOptions = [
  {
    label: "Available",
    value: "AVAILABLE",
    description: "Customers can request this booth",
  },
  {
    label: "Booked",
    value: "BOOKED",
    description: "Already booked",
  },
  {
    label: "Unavailable",
    value: "UNAVAILABLE",
    description: "Not available for public booking",
  },
];

const shapeOptions = [
  {
    label: "Rectangle",
    value: "RECTANGLE",
    description: "Simple draggable booth box",
  },
  {
    label: "Polygon",
    value: "POLYGON",
    description: "Custom booth shape with points",
  },
];

const currencyOptions = [
  {
    label: "USD",
    value: "USD",
    description: "US Dollar",
  },
  {
    label: "SYP",
    value: "SYP",
    description: "Syrian Pound",
  },
  {
    label: "SAR",
    value: "SAR",
    description: "Saudi Riyal",
  },
  {
    label: "AED",
    value: "AED",
    description: "UAE Dirham",
  },
];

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

export default function PartnerExhibitionMapPage() {
  const router = useRouter();
  const params = useParams<{ exhibitionId: string }>();
  const exhibitionId = params.exhibitionId;

  const serviceGuard = useRequireCompanyService("EXHIBITIONS");

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const mapStageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<DragState | null>(null);

  const [isDraggingBooth, setIsDraggingBooth] = useState(false);
  const [polygonPointMode, setPolygonPointMode] = useState(false);

  const [draftBooths, setDraftBooths] = useState<DraftBooth[]>([]);
  const [selectedLocalId, setSelectedLocalId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const [sectorFormTarget, setSectorFormTarget] =
    useState<ExhibitionSector | null>(null);
  const [isSectorFormOpen, setIsSectorFormOpen] = useState(false);
  const [sectorDeleteTarget, setSectorDeleteTarget] =
    useState<ExhibitionSector | null>(null);

  const exhibitionQuery = usePartnerExhibitionQuery(exhibitionId);

  const sectorsQuery = usePartnerExhibitionSectorsQuery(exhibitionId, {
    page: 1,
    limit: 100,
  });

  const uploadMapMutation = useUploadPartnerExhibitionMapFilesMutation();
  const createBoothsBulkMutation =
    useCreatePartnerExhibitionBoothsBulkMutation();
  const updateBoothsBulkMutation =
    useUpdatePartnerExhibitionBoothsBulkMutation();
  const deleteBoothMutation = useDeletePartnerExhibitionBoothMutation();
  const confirmMapMutation = useConfirmPartnerExhibitionMapMutation();

  const createSectorMutation = useCreatePartnerExhibitionSectorMutation();
  const updateSectorMutation = useUpdatePartnerExhibitionSectorMutation();
  const deleteSectorMutation = useDeletePartnerExhibitionSectorMutation();

  const exhibition = exhibitionQuery.data;
  const savedBooths = exhibition?.booths ?? [];
  const sectors = sectorsQuery.data?.data ?? exhibition?.sectors ?? [];

  const mapUrl = getMapUrl(exhibition);
  const hasMap = Boolean(mapUrl);
  const isPdfOnly = Boolean(exhibition?.mapPdfUrl && !exhibition?.mapImageUrl);
  const isMapConfirmed = Boolean(exhibition?.mapConfirmedAt);
  const hasConfirmedMapEdits = isMapConfirmed && draftBooths.length > 0;

  const savedDrafts = useMemo(() => {
    return savedBooths.map(boothToDraft);
  }, [savedBooths]);

  const allBooths = useMemo(() => {
    const editedSavedIds = new Set(
      draftBooths
        .map((booth) => booth.savedId)
        .filter((id): id is string => Boolean(id)),
    );

    return [
      ...savedDrafts.filter(
        (booth) => !booth.savedId || !editedSavedIds.has(booth.savedId),
      ),
      ...draftBooths,
    ];
  }, [draftBooths, savedDrafts]);

  const selectedBooth = allBooths.find(
    (booth) => booth.localId === selectedLocalId,
  );

  const unsavedCount = draftBooths.length;
  const savedCount = savedBooths.length;
  const totalCount = allBooths.length;

  const boothsWithoutSector = allBooths.filter((booth) => !booth.sectorId);
  const hasBoothsWithoutSector = boothsWithoutSector.length > 0;

  const canSave = hasMap && unsavedCount > 0 && !hasBoothsWithoutSector;
  const needsMapConfirmation =
    hasMap &&
    !isPdfOnly &&
    savedCount > 0 &&
    unsavedCount === 0 &&
    !isMapConfirmed;

  const canConfirmMap = needsMapConfirmation && !confirmMapMutation.isPending;
  const isSaving =
    createBoothsBulkMutation.isPending || updateBoothsBulkMutation.isPending;

  const sectorOptions = useMemo(() => {
    return sectors
      .filter((sector) => Boolean(sector.id || sector.title))
      .map((sector: ExhibitionSector) => ({
        label: sector.title,
        value: sector.id || sector.title,
        description: sector.text || "Exhibition sector",
      }));
  }, [sectors]);

  const sectorColorMap = useMemo(() => {
    const map = new globalThis.Map<string, string>();

    sectors.forEach((sector, index) => {
      const key = sector.id || sector.title;

      map.set(
        key,
        sector.color || sectorColorPalette[index % sectorColorPalette.length],
      );
    });

    return map;
  }, [sectors]);

  const checklist = useMemo(() => {
    return [
      {
        label: "Map uploaded",
        done: hasMap,
      },
      {
        label: "Image map ready",
        done: hasMap && !isPdfOnly,
      },
      {
        label: "Sectors created",
        done: sectors.length > 0,
      },
      {
        label: "All booths have sectors",
        done: totalCount > 0 && !hasBoothsWithoutSector,
      },
      {
        label: "Booths saved",
        done: savedCount > 0,
      },
      {
        label: "No unsaved changes",
        done: unsavedCount === 0,
      },
      {
        label: hasConfirmedMapEdits ? "Needs reconfirmation" : "Map confirmed",
        done: isMapConfirmed && !hasConfirmedMapEdits,
      },
    ];
  }, [
    hasMap,
    isPdfOnly,
    sectors.length,
    totalCount,
    hasBoothsWithoutSector,
    savedCount,
    unsavedCount,
    isMapConfirmed,
    hasConfirmedMapEdits,
  ]);

  if (serviceGuard.isChecking) {
    return <ServiceGuardLoader title="Exhibition map" />;
  }

  function getMapStageRect() {
    return mapStageRef.current?.getBoundingClientRect() ?? null;
  }

  function updateDraft(localId: string, patch: Partial<DraftBooth>) {
    setDraftBooths((current) =>
      current.map((booth) =>
        booth.localId === localId
          ? normalizeDraftBooth({ ...booth, ...patch })
          : booth,
      ),
    );
  }

  function updateBooth(localId: string, patch: Partial<DraftBooth>) {
    const existingDraft = draftBooths.find(
      (booth) => booth.localId === localId,
    );

    if (existingDraft) {
      updateDraft(localId, patch);
      return;
    }

    const savedBooth = savedDrafts.find((booth) => booth.localId === localId);

    if (!savedBooth) return;

    const editableCopy = normalizeDraftBooth({
      ...savedBooth,
      ...patch,
      localId: savedBooth.localId,
      savedId: savedBooth.savedId,
    });

    setDraftBooths((current) => [...current, editableCopy]);
    setSelectedLocalId(editableCopy.localId);
  }

  function changeBoothShape(localId: string, nextShape: ExhibitionBoothShape) {
    const booth = allBooths.find((item) => item.localId === localId);

    if (!booth) return;

    if (nextShape === "POLYGON") {
      const coordinates =
        booth.shape === "POLYGON" && draftToCoordinates(booth).length >= 3
          ? draftToCoordinates(booth)
          : polygonCoordinatesFromBox(
              booth.x,
              booth.y,
              booth.width,
              booth.height,
            );

      const bounds = getBoundsFromCoordinates(coordinates);

      updateBooth(localId, {
        shape: "POLYGON",
        coordinates,
        ...bounds,
      });

      return;
    }

    const bounds = getBoundsFromCoordinates(draftToCoordinates(booth));

    updateBooth(localId, {
      shape: "RECTANGLE",
      coordinates: rectangleCoordinatesFromBox(
        bounds.x,
        bounds.y,
        bounds.width,
        bounds.height,
      ),
      ...bounds,
    });

    setPolygonPointMode(false);
  }

  function beginBoothDrag(
    event: ReactPointerEvent<Element>,
    booth: DraftBooth,
    mode: DragMode,
    pointIndex?: number,
  ) {
    if (isPdfOnly) return;

    event.preventDefault();
    event.stopPropagation();

    const rect = getMapStageRect();

    if (!rect) return;

    setSelectedLocalId(booth.localId);

    dragStateRef.current = {
      mode,
      localId: booth.localId,
      pointIndex,

      startClientX: event.clientX,
      startClientY: event.clientY,

      startX: booth.x,
      startY: booth.y,
      startWidth: booth.width,
      startHeight: booth.height,
      startCoordinates: draftToCoordinates(booth),

      mapWidth: rect.width,
      mapHeight: rect.height,
    };

    setIsDraggingBooth(true);

    const currentTarget = event.currentTarget as Element & {
      setPointerCapture?: (pointerId: number) => void;
    };

    currentTarget.setPointerCapture?.(event.pointerId);
  }

  function handleBoothPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const state = dragStateRef.current;

    if (!state) return;

    const deltaXPercent =
      ((event.clientX - state.startClientX) / state.mapWidth) * 100;

    const deltaYPercent =
      ((event.clientY - state.startClientY) / state.mapHeight) * 100;

    const booth = allBooths.find((item) => item.localId === state.localId);

    if (!booth) return;

    if (state.mode === "polygon-point") {
      const pointIndex = state.pointIndex;

      if (pointIndex === undefined) return;

      const nextCoordinates = state.startCoordinates.map((point, index) =>
        index === pointIndex
          ? {
              x: roundPoint(clamp(point.x + deltaXPercent, 0, 100)),
              y: roundPoint(clamp(point.y + deltaYPercent, 0, 100)),
            }
          : point,
      );

      const bounds = getBoundsFromCoordinates(nextCoordinates);

      updateBooth(state.localId, {
        coordinates: nextCoordinates,
        ...bounds,
      });

      return;
    }

    if (state.mode === "move") {
      if (booth.shape === "POLYGON") {
        const bounds = getBoundsFromCoordinates(state.startCoordinates);

        const maxLeftDelta = -bounds.x;
        const maxRightDelta = 100 - (bounds.x + bounds.width);
        const maxTopDelta = -bounds.y;
        const maxBottomDelta = 100 - (bounds.y + bounds.height);

        const safeDeltaX = clamp(deltaXPercent, maxLeftDelta, maxRightDelta);
        const safeDeltaY = clamp(deltaYPercent, maxTopDelta, maxBottomDelta);

        const nextCoordinates = state.startCoordinates.map((point) => ({
          x: roundPoint(clamp(point.x + safeDeltaX, 0, 100)),
          y: roundPoint(clamp(point.y + safeDeltaY, 0, 100)),
        }));

        updateBooth(state.localId, {
          coordinates: nextCoordinates,
          ...getBoundsFromCoordinates(nextCoordinates),
        });

        return;
      }

      const nextX = clamp(
        state.startX + deltaXPercent,
        0,
        100 - state.startWidth,
      );

      const nextY = clamp(
        state.startY + deltaYPercent,
        0,
        100 - state.startHeight,
      );

      updateBooth(state.localId, {
        x: roundPoint(nextX),
        y: roundPoint(nextY),
        coordinates: rectangleCoordinatesFromBox(
          nextX,
          nextY,
          state.startWidth,
          state.startHeight,
        ),
      });

      return;
    }

    const nextWidth = clamp(
      state.startWidth + deltaXPercent,
      2,
      100 - state.startX,
    );

    const nextHeight = clamp(
      state.startHeight + deltaYPercent,
      2,
      100 - state.startY,
    );

    updateBooth(state.localId, {
      width: roundPoint(nextWidth),
      height: roundPoint(nextHeight),
      coordinates: rectangleCoordinatesFromBox(
        state.startX,
        state.startY,
        nextWidth,
        nextHeight,
      ),
    });
  }

  function endBoothDrag() {
    dragStateRef.current = null;
    setIsDraggingBooth(false);
  }

  function getPointFromMapClick(event: ReactMouseEvent<HTMLDivElement>) {
    const rect = getMapStageRect();

    if (!rect) return null;

    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    return {
      x: roundPoint(clamp(x, 0, 100)),
      y: roundPoint(clamp(y, 0, 100)),
    };
  }

  function handleMapClick(event: ReactMouseEvent<HTMLDivElement>) {
    if (!polygonPointMode || !selectedBooth) return;
    if (selectedBooth.shape !== "POLYGON") return;

    const point = getPointFromMapClick(event);

    if (!point) return;

    const nextCoordinates = [...draftToCoordinates(selectedBooth), point];

    updateBooth(selectedBooth.localId, {
      coordinates: nextCoordinates,
      ...getBoundsFromCoordinates(nextCoordinates),
    });
  }

  async function handleImageUpload(file?: File | null) {
    if (!file) return;

    try {
      await uploadMapMutation.mutateAsync({
        exhibitionId,
        mapImage: file,
      });

      await exhibitionQuery.refetch();
      toast.success("Map image uploaded");
    } catch {
      toast.error("Could not upload map image");
    }
  }

  async function handlePdfUpload(file?: File | null) {
    if (!file) return;

    try {
      await uploadMapMutation.mutateAsync({
        exhibitionId,
        mapPdf: file,
      });

      await exhibitionQuery.refetch();
      toast.success("Map PDF uploaded");
    } catch {
      toast.error("Could not upload map PDF");
    }
  }

  function handleAddBooth(shape: ExhibitionBoothShape = "RECTANGLE") {
    if (!hasMap) {
      toast.error("Upload the floor plan first");
      return;
    }

    if (isPdfOnly) {
      toast.error("Upload an image map to draw booths interactively");
      return;
    }

    const firstSector = sectors.find((sector) => sector.id);

    if (!firstSector?.id) {
      toast.error("Create at least one sector before adding booths");
      return;
    }

    const booth = getDefaultBooth(allBooths.length, firstSector.id);

    const nextBooth: DraftBooth =
      shape === "POLYGON"
        ? {
            ...booth,
            shape: "POLYGON",
            coordinates: polygonCoordinatesFromBox(
              booth.x,
              booth.y,
              booth.width,
              booth.height,
            ),
          }
        : booth;

    setDraftBooths((current) => [...current, nextBooth]);
    setSelectedLocalId(nextBooth.localId);
    setPolygonPointMode(false);
  }

  function handleDuplicateBooth(booth: DraftBooth) {
    if (!hasMap || isPdfOnly) {
      toast.error("Upload an image map first");
      return;
    }

    const shiftedCoordinates = draftToCoordinates(booth).map((point) => ({
      x: roundPoint(clamp(point.x + 2, 0, 100)),
      y: roundPoint(clamp(point.y + 2, 0, 100)),
    }));

    const bounds = getBoundsFromCoordinates(shiftedCoordinates);
    const nextIndex = allBooths.length + 1;

    const copy = normalizeDraftBooth({
      ...booth,
      localId: createLocalId(),
      savedId: undefined,
      code: makeCopyCode(booth.code, nextIndex),
      title: `${booth.title} Copy`,
      coordinates: shiftedCoordinates,
      ...bounds,
    });

    setDraftBooths((current) => [...current, copy]);
    setSelectedLocalId(copy.localId);
  }

  function handleRemoveLastPolygonPoint(booth: DraftBooth) {
    if (booth.shape !== "POLYGON") return;

    const coordinates = draftToCoordinates(booth);

    if (coordinates.length <= 3) {
      toast.error("Polygon must have at least 3 points");
      return;
    }

    const nextCoordinates = coordinates.slice(0, -1);

    updateBooth(booth.localId, {
      coordinates: nextCoordinates,
      ...getBoundsFromCoordinates(nextCoordinates),
    });
  }

  function requestDeleteBooth(booth: DraftBooth) {
    const isSaved = Boolean(booth.savedId);
    setDeleteTarget({ booth, isSaved });
  }

  async function confirmDeleteBooth() {
    if (!deleteTarget) return;

    const booth = deleteTarget.booth;

    if (!booth.savedId) {
      setDraftBooths((current) =>
        current.filter((item) => item.localId !== booth.localId),
      );

      if (selectedLocalId === booth.localId) {
        setSelectedLocalId(null);
      }

      setDeleteTarget(null);
      return;
    }

    try {
      await deleteBoothMutation.mutateAsync({
        exhibitionId,
        boothId: booth.savedId,
      });

      setDraftBooths((current) =>
        current.filter((item) => item.savedId !== booth.savedId),
      );

      if (selectedLocalId === booth.localId) {
        setSelectedLocalId(null);
      }

      setDeleteTarget(null);
      await exhibitionQuery.refetch();
      toast.success("Booth deleted");
    } catch {
      toast.error("Could not delete booth");
    }
  }

  function openCreateSectorModal() {
    setSectorFormTarget(null);
    setIsSectorFormOpen(true);
  }

  function openEditSectorModal(sector: ExhibitionSector) {
    setSectorFormTarget(sector);
    setIsSectorFormOpen(true);
  }

  async function handleSaveSector(payload: CreateExhibitionSectorPayload) {
    if (sectorFormTarget?.id) {
      await updateSectorMutation.mutateAsync({
        exhibitionId,
        sectorId: sectorFormTarget.id,
        payload: payload as UpdateExhibitionSectorPayload,
      });
    } else {
      await createSectorMutation.mutateAsync({
        exhibitionId,
        payload,
      });
    }

    setIsSectorFormOpen(false);
    setSectorFormTarget(null);

    await Promise.all([exhibitionQuery.refetch(), sectorsQuery.refetch()]);
  }

  async function confirmDeleteSector() {
    if (!sectorDeleteTarget?.id) return;

    const targetId = sectorDeleteTarget.id;

    try {
      await deleteSectorMutation.mutateAsync({
        exhibitionId,
        sectorId: targetId,
      });

      setDraftBooths((current) =>
        current.map((booth) =>
          booth.sectorId === targetId
            ? {
                ...booth,
                sectorId: null,
                effectiveColor: null,
              }
            : booth,
        ),
      );

      if (selectedBooth?.sectorId === targetId) {
        setSelectedLocalId(null);
      }

      setSectorDeleteTarget(null);

      await Promise.all([exhibitionQuery.refetch(), sectorsQuery.refetch()]);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleSaveAllBooths() {
    if (!hasMap) {
      toast.error("Upload the floor plan first");
      return;
    }

    if (isPdfOnly) {
      toast.error("Upload an image map to save booth positions");
      return;
    }

    if (draftBooths.length === 0) {
      toast.info("No unsaved booths to save");
      return;
    }

    const invalidBooth = draftBooths.find((booth) => !isValidDraftBooth(booth));

    if (invalidBooth) {
      toast.error(
        "Every booth must have code, title, sector, valid prices, and valid shape",
      );
      setSelectedLocalId(invalidBooth.localId);
      return;
    }

    const createItems = draftBooths.filter((booth) => !booth.savedId);
    const updateItems = draftBooths.filter((booth) => booth.savedId);

    try {
      if (createItems.length > 0) {
        await createBoothsBulkMutation.mutateAsync({
          exhibitionId,
          payload: {
            booths: createItems.map((booth, index) =>
              draftToPayload(booth, savedBooths.length + index),
            ),
          },
        });
      }

      if (updateItems.length > 0) {
        await updateBoothsBulkMutation.mutateAsync({
          exhibitionId,
          payload: {
            booths: updateItems.map((booth, index) => ({
              id: booth.savedId as string,
              ...draftToPayload(booth, index),
            })) as UpdateExhibitionBoothBulkItemPayload[],
          },
        });
      }

      setDraftBooths([]);
      setSelectedLocalId(null);
      setPolygonPointMode(false);

      await exhibitionQuery.refetch();

      toast.success("Booths saved successfully");
    } catch (error) {
      console.error("Save booths error:", error);
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleConfirmMap() {
    if (!hasMap) {
      toast.error("Upload the floor plan first");
      return;
    }

    if (isPdfOnly) {
      toast.error("Upload an image map before confirming");
      return;
    }

    if (draftBooths.length > 0) {
      toast.error("Save all unsaved booths before confirming the map");
      return;
    }

    if (savedBooths.length === 0) {
      toast.error("Add and save at least one booth before confirming the map");
      return;
    }

    if (isMapConfirmed) {
      toast.info("Map is already confirmed");
      return;
    }

    try {
      await confirmMapMutation.mutateAsync(exhibitionId);
      await exhibitionQuery.refetch();
      toast.success("Map confirmed successfully");
    } catch (error) {
      console.error("Confirm map error:", error);
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <DashboardShell
      variant="partner"
      title="Exhibition Map Studio"
      description="Upload the floor plan, manage sectors, draw booths, save changes, then confirm the interactive map."
    >
      <SectorFormModal
        open={isSectorFormOpen}
        sector={sectorFormTarget}
        loading={
          createSectorMutation.isPending || updateSectorMutation.isPending
        }
        onClose={() => {
          if (
            createSectorMutation.isPending ||
            updateSectorMutation.isPending
          ) {
            return;
          }

          setIsSectorFormOpen(false);
          setSectorFormTarget(null);
        }}
        onSubmit={handleSaveSector}
      />

      <ConfirmDialog
        open={Boolean(sectorDeleteTarget)}
        title="Delete sector?"
        description={
          sectorDeleteTarget
            ? `This will delete "${sectorDeleteTarget.title}". Booths inside it will be soft-deleted by the backend, unless one of them is booked.`
            : ""
        }
        confirmLabel="Delete sector"
        loading={deleteSectorMutation.isPending}
        onCancel={() => {
          if (deleteSectorMutation.isPending) return;
          setSectorDeleteTarget(null);
        }}
        onConfirm={() => void confirmDeleteSector()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete booth?"
        description={
          deleteTarget
            ? deleteTarget.isSaved
              ? `This will delete "${deleteTarget.booth.code}" from the backend.`
              : `This will remove unsaved booth "${deleteTarget.booth.code}".`
            : ""
        }
        confirmLabel="Delete booth"
        loading={deleteBoothMutation.isPending}
        onCancel={() => {
          if (deleteBoothMutation.isPending) return;
          setDeleteTarget(null);
        }}
        onConfirm={() => void confirmDeleteBooth()}
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/partner/exhibitions"
            className="inline-flex items-center gap-2 text-sm font-black text-[#122B4E] transition hover:text-[#F5A623]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to exhibitions
          </Link>

          <h1 className="mt-3 text-3xl font-black tracking-tight text-[#071527]">
            {exhibitionQuery.isLoading
              ? "Loading exhibition..."
              : exhibition?.title || "Exhibition map"}
          </h1>

          <p className="mt-2 text-sm font-semibold text-slate-500">
            Build your interactive map visually. Sectors own colors; booths
            inherit their color automatically.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <UploadButton
            label="Upload image"
            icon={<ImagePlus className="h-4 w-4" />}
            loading={uploadMapMutation.isPending}
            onClick={() => imageInputRef.current?.click()}
          />

          <UploadButton
            label="Upload PDF"
            icon={<UploadCloud className="h-4 w-4" />}
            loading={uploadMapMutation.isPending}
            onClick={() => pdfInputRef.current?.click()}
          />

          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              void handleImageUpload(event.target.files?.[0]);
              event.target.value = "";
            }}
          />

          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(event) => {
              void handlePdfUpload(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_430px]">
        <GlassCard className="overflow-hidden">
          <div className="mb-4 flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <StatusPill
                label={hasMap ? "Map uploaded" : "Map missing"}
                tone={hasMap ? "green" : "red"}
              />

              {isPdfOnly && <StatusPill label="PDF only" tone="orange" />}

              <StatusPill label={`${sectors.length} sectors`} tone="navy" />
              <StatusPill label={`${savedCount} saved`} tone="navy" />
              <StatusPill label={`${totalCount} total`} tone="navy" />

              {unsavedCount > 0 && (
                <StatusPill label={`${unsavedCount} unsaved`} tone="orange" />
              )}

              {isMapConfirmed && (
                <StatusPill label="Map confirmed" tone="green" />
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void Promise.all([
                    exhibitionQuery.refetch(),
                    sectorsQuery.refetch(),
                  ])
                }
                disabled={exhibitionQuery.isFetching || sectorsQuery.isFetching}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-black text-[#122B4E] transition hover:border-[#F5A623] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exhibitionQuery.isFetching || sectorsQuery.isFetching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Refresh
              </button>

              <button
                type="button"
                onClick={() => handleAddBooth("RECTANGLE")}
                disabled={!hasMap || isPdfOnly || sectors.length === 0}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-[#122B4E] px-3 text-xs font-black text-white transition hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Rectangle
              </button>

              <button
                type="button"
                onClick={() => handleAddBooth("POLYGON")}
                disabled={!hasMap || isPdfOnly || sectors.length === 0}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-[#F5A623] px-3 text-xs font-black text-[#071527] transition hover:bg-[#e69b1f] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Polygon
              </button>
            </div>
          </div>

          <StudioHint
            hasMap={hasMap}
            isPdfOnly={isPdfOnly}
            unsavedCount={unsavedCount}
            savedCount={savedCount}
            sectorsCount={sectors.length}
            isMapConfirmed={isMapConfirmed}
            polygonPointMode={polygonPointMode}
            hasConfirmedMapEdits={hasConfirmedMapEdits}
            hasBoothsWithoutSector={hasBoothsWithoutSector}
          />

          <MapCanvas
            hasMap={hasMap}
            isPdfOnly={isPdfOnly}
            mapUrl={mapUrl}
            exhibitionTitle={exhibition?.title}
            allBooths={allBooths}
            selectedLocalId={selectedLocalId}
            isDraggingBooth={isDraggingBooth}
            polygonPointMode={polygonPointMode}
            sectorColorMap={sectorColorMap}
            mapStageRef={mapStageRef}
            onMapClick={handleMapClick}
            onPointerMove={handleBoothPointerMove}
            onPointerUp={endBoothDrag}
            onUploadImage={() => imageInputRef.current?.click()}
            onOpenPdf={() => window.open(mapUrl, "_blank", "noreferrer")}
            onSelectBooth={(localId) => {
              setSelectedLocalId(localId);
              setPolygonPointMode(false);
            }}
            onBeginDrag={beginBoothDrag}
          />
        </GlassCard>

        <aside className="xl:sticky xl:top-24 xl:h-[calc(100vh-7rem)] xl:overflow-hidden">
          <div className="sela-scrollbar h-full space-y-5 overflow-y-auto pr-1">
            <SidebarPanel
              icon={<Palette className="h-5 w-5" />}
              title="Sectors"
              description="Manage sector colors and metadata."
              tone="orange"
            >
              <SectorsManager
                sectors={sectors}
                loading={sectorsQuery.isLoading}
                sectorColorMap={sectorColorMap}
                onCreate={openCreateSectorModal}
                onEdit={openEditSectorModal}
                onDelete={(sector) => setSectorDeleteTarget(sector)}
              />
            </SidebarPanel>

            <SidebarPanel
              icon={<MousePointer2 className="h-5 w-5" />}
              title="Booth editor"
              description="Select a booth to edit details and shape."
              tone="navy"
            >
              {!selectedBooth && (
                <EmptyEditor
                  hasMap={hasMap}
                  isPdfOnly={isPdfOnly}
                  sectorsCount={sectors.length}
                  onAdd={() => handleAddBooth("RECTANGLE")}
                />
              )}

              {selectedBooth && (
                <div className="mt-5 space-y-4">
                  <SelectedBoothHero
                    booth={selectedBooth}
                    color={getBoothSectorColor(selectedBooth, sectorColorMap)}
                  />

                  <EditorSection
                    icon={<Palette className="h-4 w-4" />}
                    title="Sector and status"
                    description="Sector is required. Booth color follows sector color."
                  >
                    <SelectField
                      label="Status"
                      value={selectedBooth.status}
                      options={boothStatusOptions}
                      onChange={(value) =>
                        updateBooth(selectedBooth.localId, {
                          status: value as ExhibitionBoothStatus,
                        })
                      }
                    />

                    <SelectField
                      label="Sector"
                      value={selectedBooth.sectorId || ""}
                      options={sectorOptions}
                      onChange={(value) =>
                        updateBooth(selectedBooth.localId, {
                          sectorId: value,
                          effectiveColor: null,
                        })
                      }
                    />

                    {!selectedBooth.sectorId && (
                      <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-black text-red-600">
                        Sector is required before saving this booth.
                      </div>
                    )}

                    <SectorColorPreview
                      sectorId={selectedBooth.sectorId}
                      sectorColorMap={sectorColorMap}
                    />
                  </EditorSection>

                  <EditorSection
                    icon={<Tags className="h-4 w-4" />}
                    title="Basic details"
                    description="Public booth identity and short description."
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextInput
                        label="Code"
                        value={selectedBooth.code}
                        onChange={(value) =>
                          updateBooth(selectedBooth.localId, { code: value })
                        }
                      />

                      <TextInput
                        label="Title"
                        value={selectedBooth.title}
                        onChange={(value) =>
                          updateBooth(selectedBooth.localId, { title: value })
                        }
                      />
                    </div>

                    <TextInput
                      label="Description"
                      value={selectedBooth.description}
                      onChange={(value) =>
                        updateBooth(selectedBooth.localId, {
                          description: value,
                        })
                      }
                    />

                    <TextInput
                      label="Area"
                      value={selectedBooth.area}
                      onChange={(value) =>
                        updateBooth(selectedBooth.localId, { area: value })
                      }
                    />
                  </EditorSection>
                  <EditorSection
                    icon={<BadgeDollarSign className="h-4 w-4" />}
                    title="Pricing"
                    description="Base booth prices. Setup package prices are managed separately below."
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextInput
                        label="Local price"
                        type="number"
                        value={selectedBooth.localPrice}
                        onChange={(value) =>
                          updateBooth(selectedBooth.localId, {
                            localPrice: value,
                          })
                        }
                      />

                      <TextInput
                        label="International price"
                        type="number"
                        value={selectedBooth.internationalPrice}
                        onChange={(value) =>
                          updateBooth(selectedBooth.localId, {
                            internationalPrice: value,
                          })
                        }
                      />

                      <TextInput
                        label="Legacy setup price"
                        type="number"
                        value={selectedBooth.setupPrice}
                        onChange={(value) =>
                          updateBooth(selectedBooth.localId, {
                            setupPrice: value,
                          })
                        }
                      />

                      <SelectField
                        label="Currency"
                        value={selectedBooth.currency}
                        options={currencyOptions}
                        onChange={(value) =>
                          updateBooth(selectedBooth.localId, {
                            currency: value,
                          })
                        }
                      />
                    </div>

                    <PricingPreview booth={selectedBooth} />
                  </EditorSection>

                  <BoothSetupOptionsManager
                    exhibitionId={exhibitionId}
                    boothId={selectedBooth.savedId}
                    boothCode={selectedBooth.code}
                    currency={selectedBooth.currency}
                    onChanged={async () => {
                      await exhibitionQuery.refetch();
                    }}
                  />

                  <EditorSection
                    icon={<Shapes className="h-4 w-4" />}
                    title="Shape tools"
                    description="Choose rectangle or polygon and edit points."
                  >
                    <SelectField
                      label="Shape"
                      value={selectedBooth.shape}
                      options={shapeOptions}
                      onChange={(value) =>
                        changeBoothShape(
                          selectedBooth.localId,
                          value as ExhibitionBoothShape,
                        )
                      }
                    />

                    {selectedBooth.shape === "POLYGON" && (
                      <PolygonTools
                        active={polygonPointMode}
                        pointsCount={draftToCoordinates(selectedBooth).length}
                        onToggle={() =>
                          setPolygonPointMode((current) => !current)
                        }
                        onRemoveLast={() =>
                          handleRemoveLastPolygonPoint(selectedBooth)
                        }
                      />
                    )}
                  </EditorSection>

                  <EditorSection
                    icon={<Ruler className="h-4 w-4" />}
                    title="Position"
                    description="Fine tune booth size, position, and optional rotation."
                  >
                    <PositionEditor
                      booth={selectedBooth}
                      onChange={(patch) =>
                        updateBooth(selectedBooth.localId, patch)
                      }
                    />
                  </EditorSection>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleDuplicateBooth(selectedBooth)}
                      className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm font-black text-[#122B4E] transition hover:border-[#F5A623]"
                    >
                      <Copy className="h-4 w-4" />
                      Duplicate
                    </button>

                    <button
                      type="button"
                      onClick={() => requestDeleteBooth(selectedBooth)}
                      disabled={deleteBoothMutation.isPending}
                      className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 text-sm font-black text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </SidebarPanel>

            <SidebarPanel
              icon={<Layers3 className="h-5 w-5" />}
              title="Booth layers"
              description="Saved and unsaved booth items."
              tone="blue"
            >
              <BoothsList
                booths={allBooths}
                selectedLocalId={selectedLocalId}
                dirtyIds={
                  new Set(
                    draftBooths.map((booth) => booth.savedId || booth.localId),
                  )
                }
                sectorColorMap={sectorColorMap}
                onSelect={(localId) => {
                  setSelectedLocalId(localId);
                  setPolygonPointMode(false);
                }}
              />
            </SidebarPanel>

            <SidebarPanel
              icon={<Settings2 className="h-5 w-5" />}
              title="Map actions"
              description="Save changes and confirm the interactive map."
              tone="navy"
            >
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => void handleSaveAllBooths()}
                  disabled={!canSave || isSaving}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] text-sm font-black text-white shadow-lg shadow-[#122B4E]/15 transition hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save changes
                </button>

                <button
                  type="button"
                  onClick={() => void handleConfirmMap()}
                  disabled={!canConfirmMap}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-black text-white shadow-lg shadow-emerald-500/15 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {confirmMapMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {isMapConfirmed ? "Map confirmed" : "Confirm map"}
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/partner/exhibitions")}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm font-black text-[#122B4E] transition hover:border-[#F5A623]"
                >
                  Done
                </button>
              </div>

              <Checklist items={checklist} />

              <div className="mt-4 rounded-2xl bg-[#F8FAFC] p-4">
                <div className="flex items-start gap-3">
                  <CircleDollarSign className="mt-0.5 h-5 w-5 shrink-0 text-[#F5A623]" />

                  <p className="text-xs font-semibold leading-5 text-slate-500">
                    Confirm is enabled only after uploading an image map, saving
                    at least one booth, assigning sectors, and having no unsaved
                    booth changes.
                  </p>
                </div>
              </div>
            </SidebarPanel>
          </div>
        </aside>
      </div>
    </DashboardShell>
  );
}

/* -------------------- Sidebar components -------------------- */

function SidebarPanel({
  icon,
  title,
  description,
  tone,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  tone: "navy" | "orange" | "blue";
  children: ReactNode;
}) {
  const iconClassName =
    tone === "orange"
      ? "bg-[#F5A623] text-[#071527]"
      : tone === "blue"
        ? "bg-[#2D4F7F] text-white"
        : "bg-[#122B4E] text-white";

  return (
    <GlassCard className="rounded-[1.6rem]">
      <div className="flex items-start gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm ${iconClassName}`}
        >
          {icon}
        </div>

        <div className="min-w-0">
          <h2 className="font-black text-[#071527]">{title}</h2>
          <p className="mt-1 text-sm font-semibold leading-6 text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-4">{children}</div>
    </GlassCard>
  );
}

function SectorsManager({
  sectors,
  loading,
  sectorColorMap,
  onCreate,
  onEdit,
  onDelete,
}: {
  sectors: ExhibitionSector[];
  loading: boolean;
  sectorColorMap: globalThis.Map<string, string>;
  onCreate: () => void;
  onEdit: (sector: ExhibitionSector) => void;
  onDelete: (sector: ExhibitionSector) => void;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onCreate}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] text-sm font-black text-white shadow-lg shadow-[#122B4E]/15 transition hover:-translate-y-0.5 hover:bg-[#0d213d]"
      >
        <Plus className="h-4 w-4" />
        New sector
      </button>

      <div className="sela-scrollbar mt-4 max-h-[300px] space-y-2 overflow-y-auto pr-1">
        {loading && (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-4">
            <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
          </div>
        )}

        {!loading && sectors.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-4 text-center">
            <p className="text-sm font-black text-[#122B4E]">No sectors yet</p>
            <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
              Create sectors before drawing booths.
            </p>
          </div>
        )}

        {!loading &&
          sectors.map((sector, index) => {
            const key = sector.id || sector.title;
            const color =
              sectorColorMap.get(key) ||
              sector.color ||
              sectorColorPalette[index % sectorColorPalette.length];

            return (
              <div
                key={key}
                className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-[#F5A623]/60"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border border-white shadow-sm"
                        style={{ backgroundColor: color }}
                      />

                      <p className="truncate text-sm font-black text-[#071527]">
                        {sector.title || "Sector"}
                      </p>
                    </div>

                    <p className="mt-1 line-clamp-2 text-xs font-semibold leading-5 text-slate-500">
                      {sector.text || "No description"}
                    </p>

                    {sector._count?.booths !== undefined && (
                      <p className="mt-2 text-[10px] font-black uppercase tracking-[0.12em] text-[#8EA0BA]">
                        {sector._count.booths} booth
                        {sector._count.booths === 1 ? "" : "s"}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(sector)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F4F7FB] text-[#122B4E] transition hover:bg-[#FFF8EA]"
                      aria-label="Edit sector"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(sector)}
                      disabled={!sector.id}
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label="Delete sector"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {sector.bullets?.length ? (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {sector.bullets.slice(0, 4).map((bullet) => (
                      <span
                        key={bullet}
                        className="rounded-full bg-[#F8FAFC] px-2 py-1 text-[10px] font-black text-[#60728D]"
                      >
                        {bullet}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
      </div>
    </div>
  );
}

function SelectedBoothHero({
  booth,
  color,
}: {
  booth: DraftBooth;
  color: string;
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-[#F5A623]/30 bg-gradient-to-br from-[#FFF8EA] to-white">
      <div
        className="h-2 w-full"
        style={{
          backgroundColor: color,
        }}
      />

      <div className="px-4 py-4">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-black text-[#071527] shadow-sm"
            style={{
              backgroundColor: color,
            }}
          >
            {booth.code.slice(0, 2)}
          </div>

          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#122B4E]/70">
              Selected booth
            </p>

            <p className="mt-1 truncate text-base font-black text-[#071527]">
              {booth.code} · {booth.savedId ? "Saved item" : "New item"}
            </p>

            <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
              {booth.title || "Untitled booth"} · {booth.shape}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------- Main editor components -------------------- */

function EditorSection({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E]/10 text-[#122B4E]">
          {icon}
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-black text-[#071527]">{title}</h3>
          <p className="mt-0.5 text-xs font-semibold leading-5 text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <div className="space-y-3">{children}</div>
    </section>
  );
}

function MapCanvas({
  hasMap,
  isPdfOnly,
  mapUrl,
  exhibitionTitle,
  allBooths,
  selectedLocalId,
  isDraggingBooth,
  polygonPointMode,
  mapStageRef,
  onMapClick,
  onPointerMove,
  onPointerUp,
  sectorColorMap,
  onUploadImage,
  onOpenPdf,
  onSelectBooth,
  onBeginDrag,
}: {
  hasMap: boolean;
  isPdfOnly: boolean;
  mapUrl: string;
  exhibitionTitle?: string;
  allBooths: DraftBooth[];
  selectedLocalId: string | null;
  isDraggingBooth: boolean;
  polygonPointMode: boolean;
  mapStageRef: React.RefObject<HTMLDivElement | null>;
  onMapClick: (event: ReactMouseEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
  sectorColorMap: globalThis.Map<string, string>;
  onUploadImage: () => void;
  onOpenPdf: () => void;
  onSelectBooth: (localId: string) => void;
  onBeginDrag: (
    event: ReactPointerEvent<Element>,
    booth: DraftBooth,
    mode: DragMode,
    pointIndex?: number,
  ) => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-[1.5rem] border border-slate-200 bg-[#071527]">
      {!hasMap && (
        <div className="flex min-h-[620px] items-center justify-center px-6 text-center">
          <div>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 text-[#F5A623]">
              <Map className="h-8 w-8" />
            </div>

            <h2 className="mt-5 text-2xl font-black text-white">
              Upload floor plan first
            </h2>

            <p className="mt-2 max-w-md text-sm font-semibold leading-6 text-white/60">
              Use an image for the best interactive booth placement experience.
            </p>

            <button
              type="button"
              onClick={onUploadImage}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F5A623] px-5 py-3 text-sm font-black text-[#071527]"
            >
              <ImagePlus className="h-4 w-4" />
              Upload image
            </button>
          </div>
        </div>
      )}

      {hasMap && isPdfOnly && (
        <div className="flex min-h-[620px] items-center justify-center px-6 text-center">
          <div>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 text-[#F5A623]">
              <FileText className="h-8 w-8" />
            </div>

            <h2 className="mt-5 text-2xl font-black text-white">
              PDF floor plan uploaded
            </h2>

            <p className="mt-2 max-w-md text-sm font-semibold leading-6 text-white/60">
              Upload an image version to draw booths visually. You can still
              open the uploaded PDF.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={onOpenPdf}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-[#122B4E]"
              >
                <Download className="h-4 w-4" />
                Open PDF
              </button>

              <button
                type="button"
                onClick={onUploadImage}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F5A623] px-5 py-3 text-sm font-black text-[#071527]"
              >
                <ImagePlus className="h-4 w-4" />
                Upload image
              </button>
            </div>
          </div>
        </div>
      )}

      {hasMap && !isPdfOnly && (
        <div className="relative min-h-[620px] bg-slate-950">
          <div
            ref={mapStageRef}
            className={`relative mx-auto w-full max-w-7xl select-none ${
              isDraggingBooth
                ? "cursor-grabbing"
                : polygonPointMode
                  ? "cursor-crosshair"
                  : ""
            }`}
            onClick={onMapClick}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={onPointerUp}
          >
            <img
              src={mapUrl}
              alt={exhibitionTitle || "Exhibition map"}
              className="block h-auto w-full"
              draggable={false}
            />

            <div className="absolute inset-0">
              {allBooths
                .filter((booth) => booth.shape !== "POLYGON")
                .map((booth) => {
                  const isSelected = selectedLocalId === booth.localId;
                  const isUnsaved = !booth.savedId;
                  const color = getBoothSectorColor(booth, sectorColorMap);

                  return (
                    <button
                      key={booth.localId}
                      type="button"
                      onPointerDown={(event) =>
                        onBeginDrag(event, booth, "move")
                      }
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelectBooth(booth.localId);
                      }}
                      className={`absolute touch-none border text-[10px] font-black shadow-sm transition hover:brightness-105 ${
                        isSelected
                          ? "z-20 border-[#071527] ring-4 ring-[#F5A623]/45"
                          : isUnsaved
                            ? "z-10 border-[#071527]/70"
                            : "z-10 border-white/90"
                      }`}
                      style={{
                        left: `${booth.x}%`,
                        top: `${booth.y}%`,
                        width: `${booth.width}%`,
                        height: `${booth.height}%`,
                        backgroundColor: color,
                        color: "#071527",
                        transform: `rotate(${booth.rotation || 0}deg)`,
                        transformOrigin: "center center",
                      }}
                      title={`${booth.title} - Drag to move`}
                    >
                      <span className="flex h-full w-full items-center justify-center truncate px-1">
                        {booth.code}
                      </span>

                      {isSelected && (
                        <span
                          role="button"
                          tabIndex={-1}
                          onPointerDown={(event) =>
                            onBeginDrag(event, booth, "resize")
                          }
                          className="absolute -bottom-2 -right-2 h-5 w-5 touch-none rounded-sm border-2 border-white bg-[#122B4E] shadow-lg"
                          title="Drag to resize"
                        />
                      )}
                    </button>
                  );
                })}

              <svg
                className="absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {allBooths
                  .filter((booth) => booth.shape === "POLYGON")
                  .map((booth) => {
                    const isSelected = selectedLocalId === booth.localId;
                    const coordinates = draftToCoordinates(booth);
                    const bounds = getBoundsFromCoordinates(coordinates);
                    const color = getBoothSectorColor(booth, sectorColorMap);

                    return (
                      <g key={booth.localId}>
                        <polygon
                          points={pointsToSvgPoints(coordinates)}
                          fill={color}
                          stroke={isSelected ? "#071527" : "#ffffff"}
                          strokeWidth={isSelected ? 0.28 : 0.18}
                          vectorEffect="non-scaling-stroke"
                          className="cursor-grab"
                          onPointerDown={(event) =>
                            onBeginDrag(event, booth, "move")
                          }
                          onClick={(event) => {
                            event.stopPropagation();
                            onSelectBooth(booth.localId);
                          }}
                        />

                        <text
                          x={bounds.x + bounds.width / 2}
                          y={bounds.y + bounds.height / 2}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontSize="2.4"
                          fontWeight="900"
                          fill="#071527"
                          pointerEvents="none"
                        >
                          {booth.code}
                        </text>

                        {isSelected &&
                          coordinates.map((point, pointIndex) => (
                            <circle
                              key={`${booth.localId}-${pointIndex}`}
                              cx={point.x}
                              cy={point.y}
                              r="0.45"
                              fill="#122B4E"
                              stroke="#ffffff"
                              strokeWidth="0.2"
                              vectorEffect="non-scaling-stroke"
                              className="cursor-pointer"
                              onPointerDown={(event) =>
                                onBeginDrag(
                                  event,
                                  booth,
                                  "polygon-point",
                                  pointIndex,
                                )
                              }
                            />
                          ))}
                      </g>
                    );
                  })}
              </svg>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StudioHint({
  hasMap,
  isPdfOnly,
  unsavedCount,
  savedCount,
  sectorsCount,
  isMapConfirmed,
  polygonPointMode,
  hasConfirmedMapEdits,
  hasBoothsWithoutSector,
}: {
  hasMap: boolean;
  isPdfOnly: boolean;
  unsavedCount: number;
  savedCount: number;
  sectorsCount: number;
  isMapConfirmed: boolean;
  polygonPointMode: boolean;
  hasConfirmedMapEdits: boolean;
  hasBoothsWithoutSector: boolean;
}) {
  if (!hasMap) {
    return (
      <HintBox tone="orange">
        Upload a map image first. After that you can create sectors and place
        booths.
      </HintBox>
    );
  }

  if (isPdfOnly) {
    return (
      <HintBox tone="orange">
        PDF is uploaded, but interactive drawing requires an image map.
      </HintBox>
    );
  }

  if (sectorsCount === 0) {
    return (
      <HintBox tone="orange">
        Create at least one sector before adding booths. Booth colors are
        controlled by sectors.
      </HintBox>
    );
  }

  if (hasBoothsWithoutSector) {
    return (
      <HintBox tone="orange">
        Every booth must be assigned to a sector before saving. Select each
        booth and choose its sector.
      </HintBox>
    );
  }

  if (polygonPointMode) {
    return (
      <HintBox tone="blue">
        Polygon point mode is active. Click the map to add points to the
        selected polygon.
      </HintBox>
    );
  }

  if (hasConfirmedMapEdits) {
    return (
      <HintBox tone="orange">
        This map was already confirmed. You have new booth changes. Save them,
        then confirm the map again.
      </HintBox>
    );
  }

  if (unsavedCount > 0) {
    return (
      <HintBox tone="orange">
        You have {unsavedCount} unsaved booth
        {unsavedCount === 1 ? "" : "s"}. Save changes before confirming.
      </HintBox>
    );
  }

  if (savedCount === 0) {
    return (
      <HintBox tone="navy">
        Add at least one booth, then save it before confirming.
      </HintBox>
    );
  }

  if (!isMapConfirmed) {
    return (
      <HintBox tone="green">
        All booths are saved. You can confirm the map now.
      </HintBox>
    );
  }

  return <HintBox tone="green">Map is confirmed and ready.</HintBox>;
}

function EmptyEditor({
  hasMap,
  isPdfOnly,
  sectorsCount,
  onAdd,
}: {
  hasMap: boolean;
  isPdfOnly: boolean;
  sectorsCount: number;
  onAdd: () => void;
}) {
  return (
    <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-white/70 p-5 text-center">
      <Square className="mx-auto h-8 w-8 text-[#F5A623]" />

      <p className="mt-3 text-sm font-black text-[#122B4E]">
        No booth selected
      </p>

      <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
        Select a booth from the map or create a new one.
      </p>

      <button
        type="button"
        onClick={onAdd}
        disabled={!hasMap || isPdfOnly || sectorsCount === 0}
        className="mt-4 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 py-2.5 text-xs font-black text-white transition hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus className="h-4 w-4" />
        Add rectangle
      </button>
    </div>
  );
}

function BoothsList({
  booths,
  selectedLocalId,
  dirtyIds,
  onSelect,
  sectorColorMap,
}: {
  booths: DraftBooth[];
  selectedLocalId: string | null;
  sectorColorMap: globalThis.Map<string, string>;
  dirtyIds: Set<string>;
  onSelect: (localId: string) => void;
}) {
  return (
    <div className="sela-scrollbar max-h-[340px] space-y-2 overflow-y-auto pr-1">
      {booths.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-4 text-center text-sm font-bold text-slate-500">
          No booths yet
        </div>
      )}

      {booths.map((booth) => {
        const dirtyKey = booth.savedId || booth.localId;
        const isDirty = dirtyIds.has(dirtyKey);
        const color = getBoothSectorColor(booth, sectorColorMap);

        return (
          <button
            key={booth.localId}
            type="button"
            onClick={() => onSelect(booth.localId)}
            className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3 py-3 text-left transition ${
              selectedLocalId === booth.localId
                ? "border-[#F5A623] bg-[#FFF8EA] ring-4 ring-[#F5A623]/10"
                : "border-slate-200 bg-white hover:border-[#F5A623]/60"
            }`}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-black text-[#071527]">
                {booth.code} — {booth.title}
              </p>

              <p className="mt-0.5 line-clamp-2 text-xs font-semibold leading-5 text-slate-500">
                {booth.savedId ? "Saved" : "New"}{" "}
                {isDirty ? "· Unsaved changes" : ""} · {booth.shape} ·{" "}
                {getFinalPricesLabel(booth)}
              </p>
            </div>

            <span
              className="h-5 w-5 shrink-0 rounded-full border border-white shadow-sm"
              style={{
                backgroundColor: color,
              }}
            />
          </button>
        );
      })}
    </div>
  );
}

function PolygonTools({
  active,
  pointsCount,
  onToggle,
  onRemoveLast,
}: {
  active: boolean;
  pointsCount: number;
  onToggle: () => void;
  onRemoveLast: () => void;
}) {
  return (
    <div className="rounded-2xl border border-sky-100 bg-sky-50 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-black uppercase tracking-[0.12em] text-sky-700">
          Polygon tools
        </p>

        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-black text-sky-700">
          {pointsCount} points
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onToggle}
          className={`h-10 rounded-xl text-xs font-black transition ${
            active
              ? "bg-sky-600 text-white"
              : "bg-white text-sky-700 hover:bg-sky-100"
          }`}
        >
          {active ? "Adding points" : "Add points"}
        </button>

        <button
          type="button"
          onClick={onRemoveLast}
          className="h-10 rounded-xl bg-white text-xs font-black text-red-500 transition hover:bg-red-50"
        >
          Remove last
        </button>
      </div>

      <p className="mt-2 text-xs font-semibold leading-5 text-sky-700/75">
        Click Add points, then click on the map. Drag any point to reshape.
      </p>
    </div>
  );
}

function PositionEditor({
  booth,
  onChange,
}: {
  booth: DraftBooth;
  onChange: (patch: Partial<DraftBooth>) => void;
}) {
  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-4">
      <summary className="cursor-pointer text-sm font-black text-[#122B4E]">
        Advanced position, size and rotation
      </summary>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <NumberInput
          label="X %"
          value={booth.x}
          onChange={(value) => onChange({ x: clamp(value, 0, 100) })}
        />

        <NumberInput
          label="Y %"
          value={booth.y}
          onChange={(value) => onChange({ y: clamp(value, 0, 100) })}
        />

        <NumberInput
          label="Width %"
          value={booth.width}
          onChange={(value) => onChange({ width: clamp(value, 2, 100) })}
        />

        <NumberInput
          label="Height %"
          value={booth.height}
          onChange={(value) => onChange({ height: clamp(value, 2, 100) })}
        />

        <NumberInput
          label="Rotation °"
          value={booth.rotation}
          onChange={(value) =>
            onChange({
              rotation: normalizeRotation(value),
            })
          }
        />
      </div>

      <p className="mt-3 text-xs font-semibold leading-5 text-slate-500">
        Use rotation for tilted booths. Example: -35 or 35 degrees.
      </p>
    </details>
  );
}

function SectorColorPreview({
  sectorId,
  sectorColorMap,
}: {
  sectorId?: string | null;
  sectorColorMap: globalThis.Map<string, string>;
}) {
  const color = sectorId ? sectorColorMap.get(sectorId) : undefined;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-sm font-black text-[#122B4E]">Booth color</p>

      <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-[#F8FAFC] px-4 py-3">
        <div>
          <p className="text-xs font-black uppercase tracking-wide text-slate-400">
            Controlled by sector
          </p>

          <p className="mt-1 text-sm font-bold text-[#122B4E]">
            {sectorId
              ? "Sector color applied automatically"
              : "Select sector first"}
          </p>
        </div>

        <span
          className="h-9 w-9 shrink-0 rounded-xl border border-white shadow-sm"
          style={{ backgroundColor: color || "#CBD5E1" }}
        />
      </div>
    </div>
  );
}

function PricingPreview({ booth }: { booth: DraftBooth }) {
  const localTotal = getLocalFinalPrice(booth);
  const internationalTotal = getInternationalFinalPrice(booth);

  return (
    <div className="grid gap-2 rounded-2xl border border-[#F5A623]/25 bg-[#FFF8EA] p-3 sm:grid-cols-2">
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#8EA0BA]">
          Local final
        </p>
        <p className="mt-1 text-sm font-black text-[#122B4E]">
          {formatMoney(localTotal, booth.currency)}
        </p>
      </div>

      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#8EA0BA]">
          International final
        </p>
        <p className="mt-1 text-sm font-black text-[#122B4E]">
          {formatMoney(internationalTotal, booth.currency)}
        </p>
      </div>
    </div>
  );
}

function Checklist({
  items,
}: {
  items: Array<{ label: string; done: boolean }>;
}) {
  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-sm font-black text-[#071527]">
        Confirmation checklist
      </p>

      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full ${
                item.done
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
            </span>

            <span
              className={`text-xs font-bold ${
                item.done ? "text-emerald-700" : "text-slate-500"
              }`}
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TextInput({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-black text-[#122B4E]">
        {label}
      </span>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
      />
    </label>
  );
}

function NumberInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-black text-[#122B4E]">
        {label}
      </span>

      <input
        type="number"
        value={value}
        onChange={(event) => onChange(Number(event.target.value) || 0)}
        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
      />
    </label>
  );
}

function UploadButton({
  label,
  icon,
  loading,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-[#122B4E] shadow-sm transition hover:border-[#F5A623] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {label}
    </button>
  );
}

function SectorFormModal({
  open,
  sector,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  sector: ExhibitionSector | null;
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateExhibitionSectorPayload) => void | Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [bulletsText, setBulletsText] = useState("");
  const [color, setColor] = useState(sectorColorPalette[0]);

  useEffect(() => {
    if (!open) return;

    setTitle(sector?.title || "");
    setText(sector?.text || "");
    setImageUrl(sector?.imageUrl || "");
    setBulletsText(sector?.bullets?.join("\n") || "");
    setColor(sector?.color || sectorColorPalette[0]);
  }, [open, sector]);

  if (!open) return null;

  async function handleSubmit() {
    const cleanedTitle = title.trim();

    if (!cleanedTitle) {
      toast.error("Sector title is required");
      return;
    }

    await onSubmit({
      title: cleanedTitle,
      text: text.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      bullets: bulletsText
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
      color: normalizeHexColor(color),
    });
  }

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        onClick={onClose}
        disabled={loading}
        className="absolute inset-0 bg-[#071527]/60 backdrop-blur-md disabled:cursor-not-allowed"
        aria-label="Close sector form"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-2xl shadow-[#071527]/25">
        <header className="shrink-0 border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#F5A623]">
                {sector ? "Edit Sector" : "New Sector"}
              </p>

              <h2 className="mt-2 text-2xl font-black text-[#071527]">
                {sector ? "Update sector" : "Create sector"}
              </h2>

              <p className="mt-1 text-sm font-semibold leading-6 text-slate-500">
                Booths inherit their visual color from this sector.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F4F7FB] text-[#122B4E] transition hover:bg-red-50 hover:text-red-500 disabled:opacity-60"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto bg-[#F7F8FA] p-5">
          <div className="space-y-4 rounded-[1.5rem] border border-slate-200 bg-white p-4">
            <TextInput label="Title" value={title} onChange={setTitle} />

            <TextInput label="Description" value={text} onChange={setText} />

            <TextInput
              label="Image URL"
              value={imageUrl}
              onChange={setImageUrl}
            />

            <label className="block">
              <span className="mb-2 block text-sm font-black text-[#122B4E]">
                Sector color
              </span>

              <div className="flex h-11 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4">
                <input
                  type="color"
                  value={normalizeHexColor(color)}
                  onChange={(event) => setColor(event.target.value)}
                  className="h-8 w-10 shrink-0 rounded border border-slate-200 bg-white p-0"
                />

                <input
                  value={color}
                  onChange={(event) => setColor(event.target.value)}
                  placeholder="#F5A623"
                  className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#071527] outline-none"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-black text-[#122B4E]">
                Bullets
              </span>

              <textarea
                value={bulletsText}
                onChange={(event) => setBulletsText(event.target.value)}
                rows={4}
                placeholder={"SaaS\nAI\nInfrastructure"}
                className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
              />

              <p className="mt-2 text-xs font-semibold text-slate-500">
                Write each bullet on a new line.
              </p>
            </label>
          </div>
        </div>

        <footer className="shrink-0 border-t border-slate-200 bg-white px-5 py-4">
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-2xl bg-slate-100 px-5 py-3 text-sm font-black text-[#122B4E] transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-6 py-3 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {sector ? "Save sector" : "Create sector"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  loading,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        onClick={onCancel}
        disabled={loading}
        className="absolute inset-0 bg-[#071527]/60 backdrop-blur-md disabled:cursor-not-allowed"
        aria-label="Close confirmation"
      />

      <div className="relative z-10 w-full max-w-md rounded-[2rem] border border-white/80 bg-white p-5 shadow-2xl shadow-[#071527]/25">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 disabled:opacity-60"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-4 pr-10">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertTriangle className="h-6 w-6" />
          </div>

          <div className="min-w-0">
            <h3 className="text-xl font-black text-[#071527]">{title}</h3>

            <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-2xl bg-slate-100 px-5 py-3 text-sm font-black text-[#122B4E] transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-2xl bg-red-500 px-5 py-3 text-sm font-black text-white shadow-lg shadow-red-500/20 transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function HintBox({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "green" | "orange" | "blue" | "navy";
}) {
  const className =
    tone === "green"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : tone === "blue"
        ? "border-sky-200 bg-sky-50 text-sky-700"
        : tone === "orange"
          ? "border-[#F5A623]/35 bg-[#FFF8EA] text-[#122B4E]"
          : "border-slate-200 bg-white text-[#122B4E]";

  return (
    <div
      className={`mb-4 rounded-2xl border px-5 py-4 text-sm font-black ${className}`}
    >
      {children}
    </div>
  );
}

function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: "green" | "red" | "orange" | "navy";
}) {
  const className =
    tone === "green"
      ? "bg-emerald-500/10 text-emerald-700"
      : tone === "red"
        ? "bg-red-500/10 text-red-600"
        : tone === "orange"
          ? "bg-[#F5A623]/15 text-[#122B4E]"
          : "bg-[#122B4E]/10 text-[#122B4E]";

  return (
    <span
      className={`inline-flex h-7 items-center rounded-full px-3 text-[11px] font-black ${className}`}
    >
      {label}
    </span>
  );
}

/* -------------------- helpers -------------------- */

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function roundPoint(value: number) {
  return Number(value.toFixed(2));
}

function createLocalId() {
  return `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getBoundsFromCoordinates(coordinates: ExhibitionCoordinate[]) {
  const xs = coordinates.map((point) => point.x);
  const ys = coordinates.map((point) => point.y);

  const minX = xs.length ? Math.min(...xs) : 10;
  const maxX = xs.length ? Math.max(...xs) : 20;
  const minY = ys.length ? Math.min(...ys) : 10;
  const maxY = ys.length ? Math.max(...ys) : 20;

  return {
    x: roundPoint(minX),
    y: roundPoint(minY),
    width: roundPoint(Math.max(4, maxX - minX)),
    height: roundPoint(Math.max(4, maxY - minY)),
  };
}

function rectangleCoordinatesFromBox(
  x: number,
  y: number,
  width: number,
  height: number,
): ExhibitionCoordinate[] {
  const x1 = roundPoint(clamp(x, 0, 100));
  const y1 = roundPoint(clamp(y, 0, 100));
  const x2 = roundPoint(clamp(x + width, 0, 100));
  const y2 = roundPoint(clamp(y + height, 0, 100));

  return [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ];
}

function polygonCoordinatesFromBox(
  x: number,
  y: number,
  width: number,
  height: number,
): ExhibitionCoordinate[] {
  const x1 = roundPoint(clamp(x, 0, 100));
  const y1 = roundPoint(clamp(y, 0, 100));
  const x2 = roundPoint(clamp(x + width, 0, 100));
  const y2 = roundPoint(clamp(y + height, 0, 100));

  return [
    { x: x1, y: y1 },
    { x: x2, y: y1 },
    { x: x2, y: y2 },
    { x: x1, y: y2 },
  ];
}

function boothToDraft(booth: ExhibitionBooth): DraftBooth {
  const safeCoordinates = booth.coordinates?.length
    ? booth.coordinates
    : rectangleCoordinatesFromBox(10, 10, 10, 8);

  const bounds = getBoundsFromCoordinates(safeCoordinates);

  return normalizeDraftBooth({
    localId: booth.id,
    savedId: booth.id,
    sectorId: booth.sectorId ?? null,

    code: booth.code,
    title: booth.title,
    description: booth.description || "",

    localPrice:
      booth.localPrice === null || booth.localPrice === undefined
        ? ""
        : String(booth.localPrice),
    internationalPrice:
      booth.internationalPrice === null ||
      booth.internationalPrice === undefined
        ? ""
        : String(booth.internationalPrice),
    setupPrice:
      booth.setupPrice === null || booth.setupPrice === undefined
        ? ""
        : String(booth.setupPrice),
    currency: booth.currency || "USD",
    status: booth.status || "AVAILABLE",

    shape: booth.shape || "RECTANGLE",
    coordinates: safeCoordinates,

    effectiveColor:
      booth.effectiveColor || booth.sector?.color || booth.color || null,
    area: booth.area || "",

    ...bounds,
    rotation: 0,
  });
}

function normalizeDraftBooth(booth: DraftBooth): DraftBooth {
  const next = { ...booth };

  next.rotation = normalizeRotation(Number(next.rotation) || 0);

  next.x = roundPoint(clamp(Number(next.x) || 0, 0, 100));
  next.y = roundPoint(clamp(Number(next.y) || 0, 0, 100));
  next.width = roundPoint(clamp(Number(next.width) || 4, 2, 100 - next.x));
  next.height = roundPoint(clamp(Number(next.height) || 4, 2, 100 - next.y));

  if (next.shape === "RECTANGLE") {
    next.coordinates = rectangleCoordinatesFromBox(
      next.x,
      next.y,
      next.width,
      next.height,
    );
  } else if (next.coordinates.length < 3) {
    next.coordinates = polygonCoordinatesFromBox(
      next.x,
      next.y,
      next.width,
      next.height,
    );
  } else {
    next.coordinates = next.coordinates.map((point) => ({
      x: roundPoint(clamp(point.x, 0, 100)),
      y: roundPoint(clamp(point.y, 0, 100)),
    }));
  }

  return next;
}

function draftToCoordinates(booth: DraftBooth): ExhibitionCoordinate[] {
  if (booth.shape === "RECTANGLE") {
    return rectangleCoordinatesFromBox(
      booth.x,
      booth.y,
      booth.width,
      booth.height,
    );
  }

  if (booth.coordinates.length >= 3) {
    return booth.coordinates.map((point) => ({
      x: roundPoint(clamp(point.x, 0, 100)),
      y: roundPoint(clamp(point.y, 0, 100)),
    }));
  }

  return polygonCoordinatesFromBox(booth.x, booth.y, booth.width, booth.height);
}

function draftToPayload(booth: DraftBooth, sortOrder: number) {
  const hasRotation = Math.abs(Number(booth.rotation) || 0) > 0.01;

  const payload: CreateExhibitionBoothPayload = {
    sectorId: booth.sectorId || undefined,

    code: booth.code.trim(),
    title: booth.title.trim(),
    description: booth.description.trim() || undefined,

    localPrice: Number(booth.localPrice) || 0,
    internationalPrice: Number(booth.internationalPrice) || 0,
    setupPrice: Number(booth.setupPrice) || 0,
    currency: booth.currency || "USD",
    status: booth.status || "AVAILABLE",

    shape: hasRotation ? "POLYGON" : booth.shape,
    coordinates:
      hasRotation && booth.shape === "RECTANGLE"
        ? rotatedRectangleCoordinatesFromBox(
            booth.x,
            booth.y,
            booth.width,
            booth.height,
            booth.rotation,
          )
        : draftToCoordinates(booth),

    area: booth.area.trim() || undefined,
    sortOrder,
  };

  return payload;
}

function isValidDraftBooth(booth: DraftBooth) {
  if (!booth.code.trim()) return false;
  if (!booth.title.trim()) return false;
  if (!booth.sectorId) return false;

  const localPrice = Number(booth.localPrice || 0);
  const internationalPrice = Number(booth.internationalPrice || 0);
  const setupPrice = Number(booth.setupPrice || 0);

  if (!Number.isFinite(localPrice) || localPrice < 0) return false;

  if (!Number.isFinite(internationalPrice) || internationalPrice < 0) {
    return false;
  }

  if (!Number.isFinite(setupPrice) || setupPrice < 0) return false;

  if (booth.shape === "RECTANGLE") {
    return draftToCoordinates(booth).length === 2;
  }

  return draftToCoordinates(booth).length >= 3;
}

function getDefaultBooth(index: number, sectorId: string): DraftBooth {
  const row = Math.floor(index / 5);
  const col = index % 5;

  const x = 8 + col * 12;
  const y = 10 + row * 10;
  const width = 8;
  const height = 7;
  const code = `A-${String(index + 1).padStart(2, "0")}`;

  return normalizeDraftBooth({
    localId: createLocalId(),
    savedId: undefined,
    sectorId,

    code,
    title: `Booth ${code}`,
    description: "",

    localPrice: "500",
    internationalPrice: "800",
    setupPrice: "75",
    currency: "USD",
    status: "AVAILABLE",

    shape: "RECTANGLE",
    coordinates: rectangleCoordinatesFromBox(x, y, width, height),

    effectiveColor: null,
    area: "12 sqm",

    x,
    y,
    width,
    height,
    rotation: 0,
  });
}

function makeCopyCode(code: string, index: number) {
  const cleanCode = code.trim() || "BOOTH";
  return `${cleanCode}-C${index}`;
}

function getMapUrl(exhibition?: {
  mapImageUrl?: string | null;
  mapPdfUrl?: string | null;
}) {
  return exhibition?.mapImageUrl || exhibition?.mapPdfUrl || "";
}

function pointsToSvgPoints(points: ExhibitionCoordinate[]) {
  return points.map((point) => `${point.x},${point.y}`).join(" ");
}

function rotatePoint(
  point: ExhibitionCoordinate,
  center: ExhibitionCoordinate,
  angleDegrees: number,
): ExhibitionCoordinate {
  const angle = (angleDegrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  const dx = point.x - center.x;
  const dy = point.y - center.y;

  return {
    x: roundPoint(clamp(center.x + dx * cos - dy * sin, 0, 100)),
    y: roundPoint(clamp(center.y + dx * sin + dy * cos, 0, 100)),
  };
}

function rotatedRectangleCoordinatesFromBox(
  x: number,
  y: number,
  width: number,
  height: number,
  rotation: number,
): ExhibitionCoordinate[] {
  const x1 = clamp(x, 0, 100);
  const y1 = clamp(y, 0, 100);
  const x2 = clamp(x + width, 0, 100);
  const y2 = clamp(y + height, 0, 100);

  const center = {
    x: roundPoint((x1 + x2) / 2),
    y: roundPoint((y1 + y2) / 2),
  };

  const points = [
    { x: roundPoint(x1), y: roundPoint(y1) },
    { x: roundPoint(x2), y: roundPoint(y1) },
    { x: roundPoint(x2), y: roundPoint(y2) },
    { x: roundPoint(x1), y: roundPoint(y2) },
  ];

  if (!rotation) return points;

  return points.map((point) => rotatePoint(point, center, rotation));
}

function normalizeRotation(value: number) {
  if (!Number.isFinite(value)) return 0;

  let next = value % 360;

  if (next > 180) next -= 360;
  if (next < -180) next += 360;

  return roundPoint(next);
}

function getBoothSectorColor(
  booth: DraftBooth,
  sectorColorMap: globalThis.Map<string, string>,
) {
  if (booth.sectorId) {
    const sectorColor = sectorColorMap.get(booth.sectorId);

    if (sectorColor) return sectorColor;
  }

  return booth.effectiveColor || "#CBD5E1";
}

function toNumber(value: string | number | null | undefined) {
  const numeric = Number(value ?? 0);

  return Number.isFinite(numeric) ? numeric : 0;
}

function getLocalFinalPrice(booth: DraftBooth) {
  return toNumber(booth.localPrice) + toNumber(booth.setupPrice);
}

function getInternationalFinalPrice(booth: DraftBooth) {
  return toNumber(booth.internationalPrice) + toNumber(booth.setupPrice);
}

function formatMoney(value: number, currency?: string | null) {
  return `${value.toLocaleString()} ${currency || "USD"}`.trim();
}

function getFinalPricesLabel(booth: DraftBooth) {
  return `Local ${formatMoney(getLocalFinalPrice(booth), booth.currency)} · Intl ${formatMoney(
    getInternationalFinalPrice(booth),
    booth.currency,
  )}`;
}

function normalizeHexColor(value: string) {
  const trimmed = value.trim();

  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
    return trimmed;
  }

  return "#F5A623";
}
