"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Landmark,
  Loader2,
  Map,
  MapPin,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ServiceGuardLoader } from "@/components/auth/ServiceGuardLoader";
import { GlassCard } from "@/components/ui/GlassCard";
import { useRequireCompanyService } from "@/hooks/useRequireCompanyService";
import { usePartnerExhibitionQuery } from "@/features/exhibitions/partner-exhibitions.hooks";

export default function PartnerExhibitionDetailsPage() {
  const params = useParams<{ exhibitionId: string }>();
  const exhibitionId = params.exhibitionId;

  const serviceGuard = useRequireCompanyService("EXHIBITIONS");
  const exhibitionQuery = usePartnerExhibitionQuery(exhibitionId);

  if (serviceGuard.isChecking) {
    return <ServiceGuardLoader title="Exhibition Details" />;
  }

  return (
    <DashboardShell
      variant="partner"
      title="Exhibition Details"
      description="Review exhibition information and open map manager."
    >
      {exhibitionQuery.isLoading && (
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="flex items-center gap-3 rounded-3xl bg-white px-5 py-4 shadow-sm">
            <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
            <p className="text-sm font-black text-[#122B4E]">
              Loading exhibition...
            </p>
          </div>
        </div>
      )}

      {exhibitionQuery.isError && (
        <div className="flex min-h-[60vh] items-center justify-center text-center">
          <div>
            <h2 className="text-2xl font-black text-[#071527]">
              Exhibition not found
            </h2>

            <p className="mt-2 text-sm font-semibold text-slate-500">
              This exhibition may not belong to your company.
            </p>
          </div>
        </div>
      )}

      {exhibitionQuery.data && (
        <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
          <GlassCard>
            <Link
              href="/partner/exhibitions"
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-black text-[#122B4E] shadow-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>

            <div className="mt-6">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#F5A623]">
                Exhibition
              </p>

              <h1 className="mt-2 text-4xl font-black text-[#071527]">
                {exhibitionQuery.data.title}
              </h1>

              <p className="mt-3 max-w-3xl text-sm font-semibold leading-7 text-slate-500">
                {exhibitionQuery.data.description || "No description"}
              </p>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <InfoCard
                icon={<Landmark className="h-5 w-5" />}
                label="Venue"
                value={exhibitionQuery.data.venueName || "—"}
              />

              <InfoCard
                icon={<MapPin className="h-5 w-5" />}
                label="Location"
                value={
                  [exhibitionQuery.data.city, exhibitionQuery.data.province]
                    .filter(Boolean)
                    .join(", ") || "—"
                }
              />

              <InfoCard
                icon={<CalendarDays className="h-5 w-5" />}
                label="Dates"
                value={`${formatDate(exhibitionQuery.data.startsAt)} → ${formatDate(
                  exhibitionQuery.data.endsAt,
                )}`}
              />
            </div>
          </GlassCard>

          <GlassCard>
            <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-[#122B4E] text-white">
              <Map className="h-7 w-7" />
            </div>

            <h2 className="mt-5 text-2xl font-black text-[#071527]">
              Floor plan
            </h2>

            <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
              Upload the exhibition map and place booth shapes visually.
            </p>

            <Link
              href={`/partner/exhibitions/${exhibitionQuery.data.id}/map`}
              className="mt-5 flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 text-sm font-black text-white"
            >
              <Map className="h-4 w-4" />
              Open map manager
            </Link>
          </GlassCard>
        </div>
      )}
    </DashboardShell>
  );
}

function InfoCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
        {icon}
      </div>

      <p className="mt-4 text-xs font-black uppercase tracking-[0.16em] text-[#7B8EA8]">
        {label}
      </p>

      <p className="mt-1 text-sm font-black text-[#071527]">{value}</p>
    </div>
  );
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
