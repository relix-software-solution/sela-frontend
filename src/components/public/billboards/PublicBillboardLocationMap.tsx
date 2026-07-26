"use client";

import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import { MapPin } from "lucide-react";

type PublicBillboardLocationMapProps = {
  latitude?: number | string | null;
  longitude?: number | string | null;
  title: string;
};

const locationMarker = L.divIcon({
  className: "",
  html: `<div class="sela-details-map-marker"></div>`,
  iconSize: [44, 44],
  iconAnchor: [22, 22],
});

function toNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function PublicBillboardLocationMap({
  latitude,
  longitude,
  title,
}: PublicBillboardLocationMapProps) {
  const lat = toNumber(latitude);
  const lng = toNumber(longitude);

  if (lat === null || lng === null) {
    return (
      <div className="relative z-0 flex h-[340px] items-center justify-center rounded-[1.25rem] border border-dashed border-slate-200 bg-[#F8FAFC] text-center md:h-[420px]">
        <div>
          <MapPin className="mx-auto h-9 w-9 text-[#F5A623]" />

          <h3 className="mt-3 text-lg font-black text-[#071527]">
            No coordinates available
          </h3>

          <p className="mt-2 text-sm text-[#6D829D]">
            This billboard location has not been mapped yet.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-0 h-[340px] w-full overflow-hidden rounded-[1.25rem] border border-slate-200 bg-[#071527] shadow-sm md:h-[420px]">
      <MapContainer
        center={[lat, lng]}
        zoom={15}
        scrollWheelZoom={false}
        zoomControl={false}
        className="relative z-0 h-full w-full"
        style={{
          height: "100%",
          width: "100%",
          zIndex: 0,
        }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapFocus latitude={lat} longitude={lng} />

        <Marker position={[lat, lng]} icon={locationMarker} />
      </MapContainer>

      <div className="pointer-events-none absolute bottom-4 left-4 z-[5] rounded-[1rem] border border-white/70 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-xl">
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#F5A623]">
          Exact location
        </p>

        <p className="mt-1 max-w-[250px] truncate text-sm font-black text-[#122B4E]">
          {title}
        </p>
      </div>
    </div>
  );
}

function MapFocus({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  const map = useMap();

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      map.invalidateSize();
      map.setView([latitude, longitude], 15);
    }, 180);

    return () => window.clearTimeout(timeout);
  }, [latitude, longitude, map]);

  return null;
}
