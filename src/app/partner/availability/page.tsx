"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  CalendarCheck,
  CalendarX2,
  Clock3,
  Loader2,
  MapPin,
  PackageCheck,
  RadioTower,
  Ruler,
  Search,
  UserRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ServiceGuardLoader } from "@/components/auth/ServiceGuardLoader";
import { GlassCard } from "@/components/ui/GlassCard";
import { SelectField } from "@/components/ui/SelectField";
import { useRequireCompanyService } from "@/hooks/useRequireCompanyService";
import type { Billboard } from "@/types/billboard";
import { usePartnerBillboardsQuery } from "@/features/billboards/partner-billboards.hooks";
import { usePartnerUnavailablePeriodsQuery } from "@/features/availability/partner-availability.hooks";
import { PartnerAvailabilityCalendarManager } from "@/features/availability/components/PartnerAvailabilityCalendarManager";
import { formatBillboardTotalPrice } from "@/lib/billboard-display";

type AnyRecord = Record<string, any>;

type AvailabilityTargetType = "BILLBOARD" | "ROAD_PACKAGE";

type AvailabilitySoldInfo = {
  isSold: boolean;
  soldBy: string;
  sourceLabel: string;
};

type AvailabilityTarget = {
  id: string;
  type: AvailabilityTargetType;
  title: string;
  description: string;
  billboards: Billboard[];
  primaryBillboard: Billboard;
  soldInfo: AvailabilitySoldInfo | null;
};

type RoadPackageInfo = {
  id: string;
  title: string;
};

export default function PartnerAvailabilityPage() {
  const serviceGuard = useRequireCompanyService("BILLBOARDS");
  const searchParams = useSearchParams();
  const billboardIdFromUrl = searchParams.get("billboardId");

  const [selectedTargetId, setSelectedTargetId] = useState("");

  const billboardsQuery = usePartnerBillboardsQuery({
    page: 1,
    limit: 100,
  });

  const billboards = billboardsQuery.data?.data ?? [];

  const availabilityTargets = useMemo(() => {
    return buildAvailabilityTargets(billboards);
  }, [billboards]);

  const targetFromUrl = useMemo(() => {
    if (!billboardIdFromUrl) return null;

    return (
      availabilityTargets.find((target) =>
        target.billboards.some(
          (billboard) => billboard.id === billboardIdFromUrl,
        ),
      ) ?? null
    );
  }, [availabilityTargets, billboardIdFromUrl]);

  const effectiveSelectedTargetId =
    selectedTargetId || targetFromUrl?.id || availabilityTargets[0]?.id || "";

  const selectedTarget = useMemo(() => {
    return (
      availabilityTargets.find(
        (target) => target.id === effectiveSelectedTargetId,
      ) ?? null
    );
  }, [availabilityTargets, effectiveSelectedTargetId]);

  const selectedBillboard = selectedTarget?.primaryBillboard ?? null;

  const periodsQuery = usePartnerUnavailablePeriodsQuery(
    selectedBillboard?.id || "",
  );

  const periods = periodsQuery.data ?? [];

  const activeBlocksCount = periods.filter((period) =>
    isPeriodCurrentlyActive(period.startDate, period.endDate),
  ).length;

  const totalBlockedDays = periods.reduce((total, period) => {
    return total + getDaysBetween(period.startDate, period.endDate);
  }, 0);

  const approvedBillboardsCount = billboards.filter(
    (billboard) => billboard.status === "APPROVED",
  ).length;

  const roadPackagesCount = availabilityTargets.filter(
    (target) => target.type === "ROAD_PACKAGE",
  ).length;

  const soldTargetsCount = availabilityTargets.filter((target) =>
    Boolean(target.soldInfo),
  ).length;

  const selectedSoldPeriods = useMemo(() => {
    return periods
      .map((period) => getSoldInfoFromPeriod(period as AnyRecord))
      .filter((item): item is AvailabilitySoldInfo => Boolean(item));
  }, [periods]);

  if (serviceGuard.isChecking) {
    return <ServiceGuardLoader title="Availability" />;
  }

  return (
    <DashboardShell
      variant="partner"
      title="Availability"
      description="Manage unavailable dates for your billboard inventory."
    >
      <div className="space-y-4">
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          <CompactStat
            title="Manual Blocks"
            value={String(periods.length)}
            icon={CalendarX2}
            tone="navy"
          />

          <CompactStat
            title="Active Now"
            value={String(activeBlocksCount)}
            icon={Clock3}
            tone="orange"
          />

          <CompactStat
            title="Blocked Days"
            value={String(totalBlockedDays)}
            icon={CalendarCheck}
            tone="blue"
          />

          <CompactStat
            title="Road Packages"
            value={String(roadPackagesCount)}
            icon={PackageCheck}
            tone="green"
          />

          <CompactStat
            title="Sold Targets"
            value={String(soldTargetsCount)}
            icon={BadgeCheck}
            tone="orange"
          />

          <CompactStat
            title="Selected"
            value={
              selectedTarget ? String(selectedTarget.billboards.length) : "0"
            }
            icon={Search}
            tone="blue"
          />
        </section>

        <GlassCard className="overflow-hidden rounded-[1.6rem] p-0">
          <section className="border-b border-slate-200/70 px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-3xl">
                <p className="text-[11px] font-black uppercase tracking-[0.28em] text-[#F5A623]">
                  Availability
                </p>

                <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
                  Manage unavailable dates
                </h2>

                <p className="mt-1 text-sm leading-6 text-[#60728D]">
                  Road packages are shown and managed as one target, while
                  single billboards stay independent.
                </p>
              </div>

              {selectedTarget && (
                <div className="rounded-[1rem] bg-[#122B4E] px-4 py-3 text-sm font-black text-white shadow-lg shadow-[#122B4E]/15">
                  {selectedTarget.title}
                </div>
              )}
            </div>
          </section>

          <section className="grid gap-0 bg-white/45 2xl:grid-cols-[380px_minmax(0,1fr)]">
            <AvailabilitySidebar
              targets={availabilityTargets}
              isLoading={billboardsQuery.isLoading}
              selectedTargetId={effectiveSelectedTargetId}
              onSelectTarget={setSelectedTargetId}
              selectedTarget={selectedTarget}
            />

            <main className="min-w-0 border-t border-slate-200/70 p-3 sm:p-4 2xl:border-l 2xl:border-t-0">
              {selectedTarget ? (
                <div className="space-y-4">
                  {selectedTarget.type === "ROAD_PACKAGE" && (
                    <RoadPackageBatchNotice target={selectedTarget} />
                  )}

                  {(selectedTarget.soldInfo ||
                    selectedSoldPeriods.length > 0) && (
                    <SoldStatePanel
                      target={selectedTarget}
                      soldPeriods={selectedSoldPeriods}
                    />
                  )}

                  <PartnerAvailabilityCalendarManager
                    billboardId={selectedTarget.primaryBillboard.id}
                    billboardTitle={
                      selectedTarget.type === "ROAD_PACKAGE"
                        ? `${selectedTarget.title} · Full road package`
                        : selectedTarget.title
                    }
                  />
                </div>
              ) : (
                <EmptyCalendarState isLoading={billboardsQuery.isLoading} />
              )}
            </main>
          </section>
        </GlassCard>
      </div>
    </DashboardShell>
  );
}

function AvailabilitySidebar({
  targets,
  isLoading,
  selectedTargetId,
  onSelectTarget,
  selectedTarget,
}: {
  targets: AvailabilityTarget[];
  isLoading: boolean;
  selectedTargetId: string;
  onSelectTarget: (value: string) => void;
  selectedTarget: AvailabilityTarget | null;
}) {
  const [targetSearch, setTargetSearch] = useState("");

  const filteredTargets = useMemo(() => {
    const search = targetSearch.trim().toLowerCase();

    if (!search) return targets;

    return targets.filter((target) => {
      return getTargetSearchText(target).includes(search);
    });
  }, [targets, targetSearch]);

  return (
    <aside className="bg-white/60 p-3 sm:p-4">
      <div className="space-y-3">
        <div className="rounded-[1.25rem] border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[#F5A623]">
            Availability Target
          </p>

          <h3 className="mt-2 text-lg font-black text-[#071527]">
            Select target
          </h3>

          <div className="mt-4">
            {isLoading ? (
              <div className="flex min-h-20 items-center justify-center rounded-[1rem] bg-[#F8FAFC]">
                <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
              </div>
            ) : (
              <div className="space-y-3">
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                  <input
                    type="text"
                    value={targetSearch}
                    onChange={(event) => setTargetSearch(event.target.value)}
                    placeholder="Search road package or billboard..."
                    className="w-full rounded-[1rem] border border-slate-200 bg-[#F8FAFC] py-3 pl-11 pr-10 text-sm font-bold text-[#122B4E] outline-none transition focus:border-[#F5A623] focus:bg-white focus:ring-4 focus:ring-[#F5A623]/10"
                  />

                  {targetSearch && (
                    <button
                      type="button"
                      onClick={() => setTargetSearch("")}
                      aria-label="Clear target search"
                      className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-[#122B4E]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </label>

                <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wide text-slate-400">
                  <span>
                    Showing {filteredTargets.length} of {targets.length}
                  </span>

                  {selectedTarget && (
                    <span>
                      {selectedTarget.type === "ROAD_PACKAGE"
                        ? `${selectedTarget.billboards.length} billboards`
                        : "Selected 1"}
                    </span>
                  )}
                </div>

                <SelectField
                  label="Target"
                  value={selectedTargetId}
                  onChange={onSelectTarget}
                  placeholder={
                    filteredTargets.length
                      ? "Select target"
                      : "No targets found"
                  }
                  options={filteredTargets.map((target) => ({
                    label: target.title,
                    value: target.id,
                    description: target.description,
                  }))}
                />

                <div className="sela-scrollbar max-h-[360px] space-y-2 overflow-y-auto pr-1">
                  {filteredTargets.map((target) => (
                    <TargetListButton
                      key={target.id}
                      target={target}
                      selected={target.id === selectedTargetId}
                      onClick={() => onSelectTarget(target.id)}
                    />
                  ))}
                </div>

                {filteredTargets.length === 0 && (
                  <div className="rounded-[1rem] border border-dashed border-slate-200 bg-[#F8FAFC] px-4 py-5 text-center">
                    <p className="text-sm font-black text-[#122B4E]">
                      No targets found
                    </p>

                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      Try another title, city, status, seller, or price.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* {selectedTarget && <SelectedTargetDetails target={selectedTarget} />} */}

        <div className="rounded-[1.25rem] border border-[#F5A623]/25 bg-[#F5A623]/10 p-4">
          <h3 className="text-sm font-black text-[#071527]">Quick note</h3>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            If a road package is selected, treat it as one full target. Sold or
            unavailable non-maintenance items are shown clearly with seller
            information when available.
          </p>
        </div>
      </div>
    </aside>
  );
}

function TargetListButton({
  target,
  selected,
  onClick,
}: {
  target: AvailabilityTarget;
  selected: boolean;
  onClick: () => void;
}) {
  const isRoadPackage = target.type === "ROAD_PACKAGE";
  const soldInfo = target.soldInfo;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-[1rem] border p-3 text-left transition ${
        selected
          ? "border-[#F5A623] bg-[#FFF8EB] shadow-sm"
          : "border-slate-200 bg-white hover:border-[#F5A623]/70 hover:bg-[#FFF8EB]/50"
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] ${
            isRoadPackage
              ? "bg-[#F5A623] text-[#071527]"
              : "bg-[#122B4E] text-white"
          }`}
        >
          {isRoadPackage ? (
            <PackageCheck className="h-5 w-5" />
          ) : (
            <RadioTower className="h-5 w-5" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h4 className="line-clamp-1 text-sm font-black text-[#071527]">
              {target.title}
            </h4>

            {isRoadPackage && (
              <span className="rounded-full bg-[#122B4E]/10 px-2 py-0.5 text-[9px] font-black text-[#122B4E]">
                Road
              </span>
            )}

            {soldInfo && (
              <span className="rounded-full bg-red-50 px-2 py-0.5 text-[9px] font-black text-red-600">
                Sold
              </span>
            )}
          </div>

          <p className="mt-1 line-clamp-2 text-xs font-semibold leading-5 text-slate-500">
            {target.description}
          </p>

          {soldInfo && (
            <p className="mt-1 line-clamp-1 text-[11px] font-black text-red-600">
              Sold by: {soldInfo.soldBy}
            </p>
          )}
        </div>
      </div>
    </button>
  );
}

// function SelectedTargetDetails({ target }: { target: AvailabilityTarget }) {
//   const isRoadPackage = target.type === "ROAD_PACKAGE";
//   const mainBillboard = target.primaryBillboard;
//   const soldInfo = target.soldInfo;

//   return (
//     <div className="overflow-hidden rounded-[1.25rem] border border-slate-200 bg-white shadow-sm">
//       <div className="border-b border-slate-200 bg-[#122B4E] px-4 py-4 text-white">
//         <div className="flex items-center gap-3">
//           <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] bg-[#F5A623] text-[#071527]">
//             {isRoadPackage ? (
//               <PackageCheck className="h-5 w-5" />
//             ) : (
//               <RadioTower className="h-5 w-5" />
//             )}
//           </div>

//           <div className="min-w-0">
//             <h3 className="truncate text-base font-black">{target.title}</h3>

//             <p className="mt-1 text-[10px] font-black uppercase tracking-[0.18em] text-white/60">
//               {isRoadPackage ? "ROAD PACKAGE" : mainBillboard.status || "DRAFT"}
//             </p>
//           </div>
//         </div>
//       </div>

//       <div className="space-y-2 p-3">
//         <SidebarInfo
//           icon={<RadioTower className="h-4 w-4" />}
//           label={isRoadPackage ? "Billboards in package" : "Billboard"}
//           value={String(target.billboards.length)}
//         />

//         <SidebarInfo
//           icon={<MapPin className="h-4 w-4" />}
//           label="Location"
//           value={getTargetLocationLabel(target)}
//         />

//         <SidebarInfo
//           icon={<Wallet className="h-4 w-4" />}
//           label="Price"
//           value={getTargetPriceLabel(target)}
//         />

//         <SidebarInfo
//           icon={<Ruler className="h-4 w-4" />}
//           label="Size"
//           value={
//             mainBillboard.width && mainBillboard.height
//               ? `${mainBillboard.width}m × ${mainBillboard.height}m`
//               : "Not specified"
//           }
//         />

//         <SidebarInfo
//           icon={<RadioTower className="h-4 w-4" />}
//           label="Coordinates"
//           value={
//             mainBillboard.latitude && mainBillboard.longitude
//               ? `${mainBillboard.latitude}, ${mainBillboard.longitude}`
//               : "—"
//           }
//         />

//         {soldInfo && (
//           <div className="rounded-[1rem] border border-red-100 bg-red-50 px-3 py-3">
//             <div className="flex items-start gap-2 text-red-600">
//               <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" />

//               <div>
//                 <p className="text-[10px] font-black uppercase tracking-[0.16em]">
//                   Sold
//                 </p>

//                 <p className="mt-1 text-sm font-black text-red-700">
//                   Sold by: {soldInfo.soldBy}
//                 </p>

//                 <p className="mt-1 text-xs font-semibold text-red-600/80">
//                   Source: {soldInfo.sourceLabel}
//                 </p>
//               </div>
//             </div>
//           </div>
//         )}

//         {isRoadPackage && (
//           <div className="rounded-[1rem] border border-slate-200 bg-[#F8FAFC] px-3 py-3">
//             <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
//               Package items
//             </p>

//             <div className="mt-2 max-h-[180px] space-y-1 overflow-y-auto pr-1">
//               {target.billboards.map((billboard) => {
//                 const itemSoldInfo = getBillboardSoldInfo(billboard);

//                 return (
//                   <div
//                     key={billboard.id}
//                     className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2"
//                   >
//                     <p className="line-clamp-1 text-xs font-black text-[#122B4E]">
//                       {billboard.title}
//                     </p>

//                     {itemSoldInfo ? (
//                       <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[9px] font-black text-red-600">
//                         Sold
//                       </span>
//                     ) : (
//                       <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-black text-emerald-600">
//                         Active
//                       </span>
//                     )}
//                   </div>
//                 );
//               })}
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

function RoadPackageBatchNotice({ target }: { target: AvailabilityTarget }) {
  return (
    <div className="rounded-[1.25rem] border border-[#F5A623]/30 bg-[#FFF8EB] px-4 py-3">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] bg-[#F5A623] text-[#071527]">
          <PackageCheck className="h-5 w-5" />
        </div>

        <div>
          <h3 className="text-sm font-black text-[#071527]">
            Full road package mode
          </h3>

          <p className="mt-1 text-sm font-semibold leading-6 text-slate-600">
            This target contains {target.billboards.length} billboards. Treat
            any availability block as a full-package block, not as a single
            billboard action.
          </p>
        </div>
      </div>
    </div>
  );
}

function SoldStatePanel({
  target,
  soldPeriods,
}: {
  target: AvailabilityTarget;
  soldPeriods: AvailabilitySoldInfo[];
}) {
  const targetSoldInfo = target.soldInfo;
  const soldBillboards = target.billboards
    .map((billboard) => ({
      billboard,
      soldInfo: getBillboardSoldInfo(billboard),
    }))
    .filter((item) => Boolean(item.soldInfo));

  return (
    <div className="rounded-[1.25rem] border border-red-100 bg-red-50 px-4 py-3">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] bg-red-500 text-white">
          <BadgeCheck className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-black text-red-700">
            Sold / unavailable inventory
          </h3>

          <p className="mt-1 text-sm font-semibold leading-6 text-red-600/85">
            This target has unavailable non-maintenance data. It is shown as
            sold when the backend marks it unavailable or sold.
          </p>

          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {targetSoldInfo && (
              <SoldInfoCard
                title={target.title}
                soldBy={targetSoldInfo.soldBy}
                source={targetSoldInfo.sourceLabel}
              />
            )}

            {soldBillboards.map(({ billboard, soldInfo }) => (
              <SoldInfoCard
                key={billboard.id}
                title={billboard.title}
                soldBy={soldInfo?.soldBy || "Company"}
                source={soldInfo?.sourceLabel || "Billboard status"}
              />
            ))}

            {soldPeriods.map((period, index) => (
              <SoldInfoCard
                key={`${period.soldBy}-${index}`}
                title="Unavailable period"
                soldBy={period.soldBy}
                source={period.sourceLabel}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SoldInfoCard({
  title,
  soldBy,
  source,
}: {
  title: string;
  soldBy: string;
  source: string;
}) {
  return (
    <div className="rounded-[1rem] bg-white px-3 py-2">
      <p className="line-clamp-1 text-xs font-black text-[#071527]">{title}</p>

      <div className="mt-1 flex items-center gap-2 text-red-600">
        <UserRound className="h-3.5 w-3.5" />

        <p className="text-xs font-black">Sold by: {soldBy}</p>
      </div>

      <p className="mt-1 text-[11px] font-semibold text-slate-500">{source}</p>
    </div>
  );
}

function SidebarInfo({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[1rem] bg-[#F8FAFC] px-3 py-2.5">
      <div className="flex items-center gap-2 text-[#F5A623]">
        {icon}

        <p className="text-[10px] font-black uppercase tracking-[0.16em]">
          {label}
        </p>
      </div>

      <p className="mt-1 break-words text-sm font-black leading-6 text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function EmptyCalendarState({ isLoading }: { isLoading: boolean }) {
  return (
    <div className="flex min-h-[520px] items-center justify-center rounded-[1.25rem] border border-slate-200 bg-white p-8 text-center">
      {isLoading ? (
        <div className="flex items-center gap-3 rounded-[1rem] bg-[#F8FAFC] px-5 py-4">
          <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />

          <p className="text-sm font-black text-[#122B4E]">
            Loading availability targets...
          </p>
        </div>
      ) : (
        <div>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
            <RadioTower className="h-7 w-7" />
          </div>

          <h2 className="mt-4 text-xl font-black text-[#071527]">
            Choose a target
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
            Select a billboard or road package from the side panel to manage
            unavailable dates.
          </p>
        </div>
      )}
    </div>
  );
}

function CompactStat({
  title,
  value,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  icon: LucideIcon;
  tone: "navy" | "blue" | "orange" | "green";
}) {
  const toneClass =
    tone === "green"
      ? "bg-emerald-500 text-white"
      : tone === "orange"
        ? "bg-[#F5A623] text-[#071527]"
        : tone === "blue"
          ? "bg-[#2D4F7F] text-white"
          : "bg-[#122B4E] text-white";

  return (
    <div className="flex min-h-[76px] items-center gap-3 rounded-[1.25rem] border border-white/70 bg-white/75 px-4 py-3 shadow-[0_14px_35px_rgba(18,43,78,0.07)] backdrop-blur-xl">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] shadow-md ${toneClass}`}
      >
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0">
        <p className="line-clamp-1 text-[11px] font-black uppercase tracking-wide text-[#60728D]">
          {title}
        </p>

        <p className="mt-1 text-2xl font-black leading-none tracking-tight text-[#071527]">
          {value}
        </p>
      </div>
    </div>
  );
}

function buildAvailabilityTargets(billboards: Billboard[]) {
  const packageGroups = new Map<
    string,
    {
      info: RoadPackageInfo;
      billboards: Billboard[];
    }
  >();

  const standaloneBillboards: Billboard[] = [];

  billboards.forEach((billboard) => {
    const roadPackage = getRoadPackageInfo(billboard);

    if (!roadPackage?.id) {
      standaloneBillboards.push(billboard);
      return;
    }

    const current = packageGroups.get(roadPackage.id);

    if (current) {
      current.billboards.push(billboard);

      if (
        current.info.title.startsWith("Road package ") &&
        !roadPackage.title.startsWith("Road package ")
      ) {
        current.info.title = roadPackage.title;
      }

      return;
    }

    packageGroups.set(roadPackage.id, {
      info: roadPackage,
      billboards: [billboard],
    });
  });

  const packageTargets: AvailabilityTarget[] = Array.from(
    packageGroups.values(),
  )
    .filter((group) => group.billboards.length > 1)
    .map((group) => {
      const soldInfo = getTargetSoldInfo(group.billboards);

      return {
        id: `road:${group.info.id}`,
        type: "ROAD_PACKAGE",
        title: group.info.title,
        description: `${group.billboards.length} billboards · ${getTargetLocationLabelFromBillboards(
          group.billboards,
        )}`,
        billboards: group.billboards,
        primaryBillboard: group.billboards[0],
        soldInfo,
      };
    });

  const packageSingleBillboards = Array.from(packageGroups.values())
    .filter((group) => group.billboards.length <= 1)
    .flatMap((group) => group.billboards);

  const billboardTargets: AvailabilityTarget[] = [
    ...standaloneBillboards,
    ...packageSingleBillboards,
  ].map((billboard) => ({
    id: `billboard:${billboard.id}`,
    type: "BILLBOARD",
    title: billboard.title,
    description: [
      billboard.city,
      billboard.status || "DRAFT",
      formatBillboardTotalPrice(billboard),
    ]
      .filter(Boolean)
      .join(" · "),
    billboards: [billboard],
    primaryBillboard: billboard,
    soldInfo: getBillboardSoldInfo(billboard),
  }));

  return [...packageTargets, ...billboardTargets].sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === "ROAD_PACKAGE" ? -1 : 1;
    }

    return a.title.localeCompare(b.title);
  });
}

function getRoadPackageInfo(billboard: Billboard): RoadPackageInfo | null {
  const record = billboard as AnyRecord;

  const roadPackage =
    record.roadPackage ||
    record.road_package ||
    record.package ||
    record.bundle ||
    record.roadPackageItem?.roadPackage ||
    record.roadPackageBillboard?.roadPackage ||
    null;

  const road =
    roadPackage?.road ||
    roadPackage?.route ||
    roadPackage?.roadInfo ||
    record.road ||
    record.route ||
    record.roadInfo ||
    null;

  const id = pickString(
    roadPackage?.id,
    roadPackage?.roadPackageId,
    roadPackage?.packageId,
    roadPackage?.bundleId,
    record.roadPackageId,
    record.packageId,
    record.bundleId,
    record.road_package_id,
    record.roadPackage?.id,
    record.road_package?.id,
  );

  if (!id) return null;

  const title =
    pickString(
      roadPackage?.title,
      roadPackage?.name,
      roadPackage?.displayName,
      roadPackage?.packageTitle,
      roadPackage?.roadPackageTitle,
      roadPackage?.label,

      road?.title,
      road?.name,
      road?.displayName,
      road?.roadTitle,
      road?.roadName,

      record.roadPackageTitle,
      record.roadPackageName,
      record.packageTitle,
      record.packageName,
      record.bundleTitle,
      record.bundleName,
      record.roadTitle,
      record.roadName,
      record.routeTitle,
      record.routeName,
    ) || getRoadPackageFallbackTitle(billboard, id);

  return {
    id,
    title,
  };
}

function getRoadPackageFallbackTitle(billboard: Billboard, id: string) {
  const location = [billboard.city, billboard.province, billboard.country]
    .filter(Boolean)
    .join("، ");

  if (location) {
    return `Road package - ${location}`;
  }

  return `Road package ${id.slice(0, 8)}`;
}
function getTargetSoldInfo(billboards: Billboard[]) {
  const soldInfos = billboards
    .map((billboard) => getBillboardSoldInfo(billboard))
    .filter((item): item is AvailabilitySoldInfo => Boolean(item));

  if (soldInfos.length === 0) return null;

  const sellers = Array.from(new Set(soldInfos.map((item) => item.soldBy)));

  return {
    isSold: true,
    soldBy: sellers.join(", "),
    sourceLabel:
      soldInfos.length === billboards.length
        ? "Full road package sold"
        : `${soldInfos.length} billboard(s) sold inside package`,
  };
}

function getBillboardSoldInfo(
  billboard: Billboard,
): AvailabilitySoldInfo | null {
  const record = billboard as AnyRecord;

  const status = normalizeText(
    pickString(
      record.availabilityStatus,
      record.saleStatus,
      record.bookingStatus,
      record.inventoryStatus,
      record.status,
    ),
  );

  const reason = normalizeText(
    pickString(
      record.unavailableReason,
      record.blockReason,
      record.reason,
      record.currentUnavailablePeriod?.reason,
      record.currentUnavailablePeriod?.type,
      record.currentUnavailablePeriod?.source,
      record.unavailablePeriod?.reason,
      record.unavailablePeriod?.type,
      record.unavailabilityType,
    ),
  );

  const explicitSold = Boolean(
    record.isSold ||
    record.soldAt ||
    record.soldBy ||
    record.soldById ||
    record.soldByName,
  );

  const maintenance =
    reason.includes("MAINTENANCE") ||
    reason.includes("SERVICE") ||
    reason.includes("REPAIR");

  const soldByStatus =
    status === "SOLD" ||
    status === "BOOKED" ||
    status === "RESERVED" ||
    status === "UNAVAILABLE";

  const soldByReason =
    reason.includes("SOLD") ||
    reason.includes("SALE") ||
    reason.includes("BOOKING") ||
    reason.includes("BOOKED") ||
    reason.includes("CUSTOMER") ||
    reason.includes("MANUAL_SALE") ||
    reason.includes("OFFLINE_SALE");

  const shouldShowSold =
    explicitSold || soldByReason || (soldByStatus && !maintenance);

  if (!shouldShowSold) return null;

  const soldBy =
    pickString(
      record.soldByName,
      record.soldBy?.fullName,
      record.soldBy?.name,
      record.soldBy?.email,
      record.seller?.fullName,
      record.seller?.name,
      record.createdBy?.fullName,
      record.createdBy?.name,
      record.blockedBy?.fullName,
      record.blockedBy?.name,
      record.currentUnavailablePeriod?.soldBy?.fullName,
      record.currentUnavailablePeriod?.soldBy?.name,
      record.currentUnavailablePeriod?.createdBy?.fullName,
      record.currentUnavailablePeriod?.createdBy?.name,
      record.currentUnavailablePeriod?.seller?.fullName,
      record.currentUnavailablePeriod?.seller?.name,
      record.company?.name,
    ) || "Company";

  const sourceLabel =
    reason && !maintenance
      ? formatReasonLabel(reason)
      : status
        ? formatReasonLabel(status)
        : "Sold manually";

  return {
    isSold: true,
    soldBy,
    sourceLabel,
  };
}

function getSoldInfoFromPeriod(period: AnyRecord): AvailabilitySoldInfo | null {
  const reason = normalizeText(
    pickString(
      period.reason,
      period.type,
      period.source,
      period.unavailableReason,
      period.blockReason,
      period.status,
    ),
  );

  const maintenance =
    reason.includes("MAINTENANCE") ||
    reason.includes("SERVICE") ||
    reason.includes("REPAIR");

  const isSold =
    Boolean(period.isSold || period.soldBy || period.soldById) ||
    reason.includes("SOLD") ||
    reason.includes("SALE") ||
    reason.includes("BOOKING") ||
    reason.includes("BOOKED") ||
    (normalizeText(period.status) === "UNAVAILABLE" && !maintenance);

  if (!isSold || maintenance) return null;

  const soldBy =
    pickString(
      period.soldByName,
      period.soldBy?.fullName,
      period.soldBy?.name,
      period.seller?.fullName,
      period.seller?.name,
      period.createdBy?.fullName,
      period.createdBy?.name,
      period.blockedBy?.fullName,
      period.blockedBy?.name,
    ) || "Company";

  return {
    isSold: true,
    soldBy,
    sourceLabel: reason ? formatReasonLabel(reason) : "Unavailable period",
  };
}

function getTargetSearchText(target: AvailabilityTarget) {
  const parts = [
    target.title,
    target.description,
    target.type,
    target.soldInfo?.soldBy,
    target.soldInfo?.sourceLabel,
    ...target.billboards.flatMap((billboard) => {
      const soldInfo = getBillboardSoldInfo(billboard);

      return [
        billboard.title,
        billboard.city,
        billboard.province,
        billboard.country,
        billboard.status,
        String(billboard.price ?? ""),
        soldInfo?.soldBy,
        soldInfo?.sourceLabel,
      ];
    }),
  ];

  return parts.filter(Boolean).join(" ").toLowerCase();
}

function getTargetLocationLabel(target: AvailabilityTarget) {
  return getTargetLocationLabelFromBillboards(target.billboards);
}

function getTargetLocationLabelFromBillboards(billboards: Billboard[]) {
  const locations = billboards
    .map((billboard) =>
      [billboard.city, billboard.province, billboard.country]
        .filter(Boolean)
        .join(", "),
    )
    .filter(Boolean);

  const uniqueLocations = Array.from(new Set(locations));

  if (uniqueLocations.length === 0) return "—";
  if (uniqueLocations.length === 1) return uniqueLocations[0];

  return `${uniqueLocations[0]} + ${uniqueLocations.length - 1} more`;
}

function getTargetPriceLabel(target: AvailabilityTarget) {
  if (target.type === "BILLBOARD") {
    return target.primaryBillboard.price
      ? `${formatBillboardTotalPrice(target.primaryBillboard)}`
      : "—";
  }

  const prices = target.billboards
    .map((billboard) => formatBillboardTotalPrice(billboard))
    .filter((price) => price && price !== "Contact");

  if (prices.length === 0) return "Package pricing";

  return `${target.billboards.length} billboards · ${prices[0]} first item`;
}

function getDaysBetween(startDate: string, endDate: string) {
  const start = normalizeDate(new Date(startDate));
  const end = normalizeDate(new Date(endDate));

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 0;
  }

  const diff = end.getTime() - start.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;

  return Math.max(days, 0);
}

function isPeriodCurrentlyActive(startDate: string, endDate: string) {
  const today = normalizeDate(new Date());
  const start = normalizeDate(new Date(startDate));
  const end = normalizeDate(new Date(endDate));

  if (
    Number.isNaN(today.getTime()) ||
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime())
  ) {
    return false;
  }

  return today >= start && today <= end;
}

function normalizeDate(date: Date) {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized;
}

function pickString(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }
  }

  return "";
}

function normalizeText(value?: unknown) {
  if (!value) return "";

  return String(value).trim().toUpperCase();
}

function formatReasonLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
