import {
  Building2,
  CalendarCheck,
  RadioTower,
  Users,
  ShieldCheck,
  Clock3,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { StatCard } from "@/components/ui/StatCard";
import { GlassCard } from "@/components/ui/GlassCard";
import { ActionCard } from "@/components/ui/ActionCard";

const approvals = [
  "Main highway LED screen",
  "Airport road premium billboard",
  "City center static billboard",
];

const bookings = [
  {
    company: "Acme LLC",
    billboard: "Main highway LED screen",
    status: "CONTACTED",
  },
  {
    company: "Nova Agency",
    billboard: "City center static billboard",
    status: "PENDING",
  },
  {
    company: "Blue Media",
    billboard: "Airport road premium billboard",
    status: "NEW",
  },
];

export default function SuperAdminPage() {
  return (
    <DashboardShell
      variant="super-admin"
      title="Super Admin Command Center"
      description="Review companies, billboards, booking requests, and system activity."
    >
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          title="Companies"
          value="24"
          description="Media partners"
          icon={Building2}
          tone="navy"
        />

        <StatCard
          title="Users"
          value="142"
          description="Admins & customers"
          icon={Users}
          tone="blue"
        />

        <StatCard
          title="Pending"
          value="18"
          description="Need approval"
          icon={RadioTower}
          tone="orange"
        />

        <StatCard
          title="Bookings"
          value="37"
          description="Active requests"
          icon={CalendarCheck}
          tone="green"
        />

        <StatCard
          title="Approved"
          value="86"
          description="Live billboards"
          icon={ShieldCheck}
          tone="navy"
        />

        <StatCard
          title="Review Time"
          value="4.2h"
          description="Average response"
          icon={Clock3}
          tone="blue"
        />
      </div>

      {/* Middle Section */}
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.08fr_0.92fr]">
        <GlassCard>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-[#F5A623]">
                Approval Queue
              </p>

              <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
                Billboards waiting for review
              </h2>
            </div>

            <div className="w-fit rounded-full bg-[#122B4E] px-4 py-2 text-sm font-bold text-white shadow-sm">
              18 pending
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {approvals.map((item, index) => (
              <div
                key={item}
                className="group flex flex-col gap-4 rounded-[1.5rem] border border-white/80 bg-white/65 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F5A623]/15 font-black text-[#122B4E]">
                    {index + 1}
                  </div>

                  <div>
                    <h3 className="font-bold leading-tight text-[#071527]">
                      {item}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Submitted by partner company
                    </p>
                  </div>
                </div>

                <button className="w-full rounded-2xl bg-[#122B4E] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0d213d] sm:w-auto">
                  Review
                </button>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="overflow-hidden">
          <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-[#F5A623]">
            Map Intelligence
          </p>

          <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
            Billboard coverage preview
          </h2>

          <div className="relative mt-5 h-72 overflow-hidden rounded-[1.6rem] bg-[#071527]">
            <div className="absolute inset-0 sela-grid-bg opacity-20" />

            <div className="absolute left-10 top-10 h-24 w-24 rounded-full bg-[#F5A623]/25 blur-2xl" />
            <div className="absolute bottom-8 right-8 h-28 w-28 rounded-full bg-[#2D4F7F]/35 blur-2xl" />

            <div className="absolute left-[20%] top-[35%] h-4 w-4 rounded-full bg-[#F5A623] shadow-[0_0_0_10px_rgba(245,166,35,0.18)]" />
            <div className="absolute left-[55%] top-[52%] h-4 w-4 rounded-full bg-white shadow-[0_0_0_10px_rgba(255,255,255,0.16)]" />
            <div className="absolute left-[72%] top-[25%] h-4 w-4 rounded-full bg-[#F5A623] shadow-[0_0_0_10px_rgba(245,166,35,0.18)]" />

            <div className="absolute bottom-5 left-5 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-white backdrop-blur-xl">
              <p className="text-2xl font-black">86</p>
              <p className="text-sm text-white/70">Active locations</p>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Bottom Section */}
      <div className="mt-5 grid gap-5 xl:grid-cols-[0.82fr_1.18fr]">
        <GlassCard>
          <h2 className="text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
            Quick Actions
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <ActionCard
              title="Create Company"
              description="Add a new media partner to the platform."
              icon={Building2}
            />

            <ActionCard
              title="Review Billboards"
              description="Approve or reject submitted billboard listings."
              icon={ShieldCheck}
            />
          </div>
        </GlassCard>

        <GlassCard>
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
              Recent Booking Requests
            </h2>

            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F5A623]/15">
              <Clock3 className="h-5 w-5 text-[#F5A623]" />
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {bookings.map((booking) => (
              <div
                key={`${booking.company}-${booking.billboard}`}
                className="grid gap-3 rounded-[1.5rem] border border-white/80 bg-white/65 p-4 transition-all duration-300 hover:bg-white/90 hover:shadow-md sm:grid-cols-[1fr_auto] sm:items-center"
              >
                <div>
                  <h3 className="font-bold text-[#071527]">
                    {booking.company}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {booking.billboard}
                  </p>
                </div>

                <span className="w-fit rounded-full bg-[#F5A623]/15 px-3 py-1.5 text-xs font-black tracking-wide text-[#122B4E]">
                  {booking.status}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </DashboardShell>
  );
}
