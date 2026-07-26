"use client";

import { useRouter } from "next/navigation";

import type { Billboard } from "@/types/billboard";
import {
  formatBillboardTotalPrice,
  formatBillboardType,
} from "@/lib/billboard-display";

type BillboardBundleContext = {
  type: "OFFER" | "ROAD_PACKAGE";
  title: string;
  count: number;
};

type PublicBillboardsTableProps = {
  billboards: Billboard[];
  selectedBillboardId?: string;
  selectedBillboardIds: string[];
  canAddToRequest?: boolean;
  bookingLockedByBundle?: boolean;
  getBillboardBundleContext: (
    billboardId: string,
  ) => BillboardBundleContext | null;
  onSelect: (billboard: Billboard) => void;
  onToggleBookingSelection?: (billboard: Billboard) => void;
};

export function PublicBillboardsTable({
  billboards,
  selectedBillboardId,
  selectedBillboardIds,
  canAddToRequest = true,
  bookingLockedByBundle = false,
  getBillboardBundleContext,
  onSelect,
  onToggleBookingSelection,
}: PublicBillboardsTableProps) {
  const router = useRouter();

  return (
    <div className="w-full max-w-full overflow-hidden rounded-[1.15rem] border border-slate-200 bg-white shadow-lg shadow-[#071527]/5">
      <table className="w-full table-fixed border-collapse text-left">
        <colgroup>
          <col className="w-[34px]" />
          <col />
          <col className="w-[68px]" />
          <col className="w-[68px]" />
        </colgroup>

        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            <th className="px-2 py-2.5 text-[10px] font-black uppercase tracking-[0.08em] text-slate-500">
              #
            </th>

            <th className="px-1.5 py-2.5 text-[10px] font-black uppercase tracking-[0.08em] text-slate-500">
              Billboard
            </th>

            <th className="px-1.5 py-2.5 text-[10px] font-black uppercase tracking-[0.08em] text-slate-500">
              Price
            </th>

            <th className="px-1.5 py-2.5 text-right text-[10px] font-black uppercase tracking-[0.08em] text-slate-500">
              Action
            </th>
          </tr>
        </thead>

        <tbody>
          {billboards.map((billboard, index) => {
            const bundleContext = getBillboardBundleContext(billboard.id);

            const active = selectedBillboardId === billboard.id;
            const selectedForBooking = selectedBillboardIds.includes(
              billboard.id,
            );

            const isHighlighted = active || selectedForBooking;

            return (
              <tr
                key={billboard.id}
                onClick={() => onSelect(billboard)}
                className={`cursor-pointer border-b border-slate-100 transition last:border-b-0 ${
                  isHighlighted
                    ? "bg-[#F5A623]/12"
                    : "bg-white hover:bg-slate-50"
                }`}
              >
                <td className="px-2 py-3 align-top text-xs font-black text-slate-500">
                  {index + 1}
                </td>

                <td className="min-w-0 px-1.5 py-3 align-top">
                  <p className="truncate text-[12px] font-black leading-5 text-[#071527]">
                    {billboard.title}
                  </p>

                  <p className="truncate text-[10.5px] font-semibold leading-5 text-slate-500">
                    {[billboard.city, billboard.province]
                      .filter(Boolean)
                      .join(", ") || "Unknown"}
                  </p>

                  <div className="mt-1 flex min-w-0 items-center gap-1">
                    <span className="truncate rounded-md bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-600">
                      {formatBillboardType(billboard)}
                    </span>

                    {bundleContext && (
                      <span className="shrink-0 rounded-md bg-[#F5A623]/15 px-1.5 py-0.5 text-[9.5px] font-bold text-[#B97800]">
                        {bundleContext.type === "OFFER" ? "Offer" : "Package"} ·{" "}
                        {bundleContext.count}
                      </span>
                    )}
                  </div>
                </td>

                <td className="px-1.5 py-3 align-top">
                  <p className="truncate text-[11px] font-black leading-5 text-[#071527]">
                    {formatBillboardTotalPrice(billboard)}
                  </p>

                  <p className="truncate text-[9.5px] font-bold leading-4 text-emerald-600">
                    Available
                  </p>
                </td>

                <td className="px-1.5 py-3 align-top">
                  <div className="flex flex-col items-end gap-1">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        router.push(`/billboards/${billboard.id}`);
                      }}
                      className="h-7 w-full rounded-md bg-[#122B4E] text-[10px] font-black text-white transition hover:bg-[#0d213d]"
                    >
                      View
                    </button>

                    {onToggleBookingSelection && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onToggleBookingSelection(billboard);
                        }}
                        disabled={
                          (!canAddToRequest && !selectedForBooking) ||
                          (bookingLockedByBundle && selectedForBooking)
                        }
                        className={`h-7 w-full rounded-md text-[10px] font-black transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          selectedForBooking
                            ? "bg-[#F5A623] text-[#071527]"
                            : "border border-slate-200 bg-white text-[#122B4E] hover:border-[#F5A623] hover:bg-[#F5A623]/10"
                        }`}
                      >
                        {selectedForBooking
                          ? "Added"
                          : !canAddToRequest
                            ? "Date"
                            : "Add"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
