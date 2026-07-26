"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Billboard } from "@/types/billboard";

export type BookingCartBundleType = "OFFER" | "ROAD_PACKAGE";

export type BookingCartBundle = {
  type: BookingCartBundleType;
  id: string;
  title: string;
  billboardIds: string[];
};

type BillboardBookingCartState = {
  selectedBillboards: Billboard[];
  selectedBillboardIds: string[];

  selectedBundle: BookingCartBundle | null;

  addBillboard: (billboard: Billboard) => void;
  addBillboardsAsBundle: (params: {
    billboards: Billboard[];
    bundle: BookingCartBundle;
  }) => void;

  removeBillboard: (billboardId: string) => void;
  toggleBillboard: (billboard: Billboard) => void;
  isSelected: (billboardId: string) => boolean;
  clearCart: () => void;
};

export const useBillboardBookingCartStore = create<BillboardBookingCartState>()(
  persist(
    (set, get) => ({
      selectedBillboards: [],
      selectedBillboardIds: [],
      selectedBundle: null,

      addBillboard: (billboard) => {
        const exists = get().selectedBillboardIds.includes(billboard.id);

        if (exists) return;

        set((state) => ({
          selectedBundle: null,
          selectedBillboards: [...state.selectedBillboards, billboard],
          selectedBillboardIds: [...state.selectedBillboardIds, billboard.id],
        }));
      },

      addBillboardsAsBundle: ({ billboards, bundle }) => {
        const uniqueBillboards = billboards.filter(
          (billboard, index, array) => {
            return (
              array.findIndex((item) => item.id === billboard.id) === index
            );
          },
        );

        set({
          selectedBundle: {
            ...bundle,
            billboardIds: uniqueBillboards.map((billboard) => billboard.id),
          },
          selectedBillboards: uniqueBillboards,
          selectedBillboardIds: uniqueBillboards.map(
            (billboard) => billboard.id,
          ),
        });
      },

      removeBillboard: (billboardId) => {
        const selectedBundle = get().selectedBundle;

        /**
         * إذا السلة فيها عرض أو road package، ممنوع حذف لوحة واحدة منه.
         * الحجز لازم يكون كامل وحصري.
         */
        if (selectedBundle) return;

        set((state) => ({
          selectedBillboards: state.selectedBillboards.filter(
            (billboard) => billboard.id !== billboardId,
          ),
          selectedBillboardIds: state.selectedBillboardIds.filter(
            (id) => id !== billboardId,
          ),
        }));
      },

      toggleBillboard: (billboard) => {
        const exists = get().selectedBillboardIds.includes(billboard.id);

        if (exists) {
          get().removeBillboard(billboard.id);
          return;
        }

        get().addBillboard(billboard);
      },

      isSelected: (billboardId) => {
        return get().selectedBillboardIds.includes(billboardId);
      },

      clearCart: () => {
        set({
          selectedBundle: null,
          selectedBillboards: [],
          selectedBillboardIds: [],
        });
      },
    }),
    {
      name: "sela-billboard-booking-cart",
    },
  ),
);
