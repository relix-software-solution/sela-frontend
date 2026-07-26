"use client";

import { useMemo, useState } from "react";
import {
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  Clock3,
  Loader2,
  Search,
  Filter,
  Inbox,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatCard } from "@/components/ui/StatCard";
import type { Notification } from "@/types/notification";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "@/features/notifications/notifications.hooks";

export default function SuperAdminNotificationsPage() {
  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(true);

  const notificationsQuery = useNotificationsQuery({
    page,
    limit: 20,
    unreadOnly,
  });

  const markReadMutation = useMarkNotificationReadMutation();
  const markAllReadMutation = useMarkAllNotificationsReadMutation();

  const notifications = notificationsQuery.data?.data ?? [];
  const meta = notificationsQuery.data?.meta;

  const filteredNotifications = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return notifications;

    return notifications.filter((notification) => {
      return (
        notification.title?.toLowerCase().includes(value) ||
        notification.message?.toLowerCase().includes(value) ||
        notification.type?.toLowerCase().includes(value) ||
        notification.entityType?.toLowerCase().includes(value)
      );
    });
  }, [notifications, search]);

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length;

  const readCount = notifications.filter(
    (notification) => notification.isRead,
  ).length;

  async function handleMarkRead(notification: Notification) {
    if (notification.isRead) return;
    await markReadMutation.mutateAsync(notification.id);
  }

  async function handleMarkAllRead() {
    await markAllReadMutation.mutateAsync();
  }

  return (
    <DashboardShell
      variant="super-admin"
      title="Notifications"
      description="Track system activity, billboard approvals, and booking updates."
    >
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          title="Total"
          value={String(meta?.total ?? notifications.length)}
          description="System events"
          icon={Bell}
          tone="navy"
        />

        <StatCard
          title="Unread"
          value={String(unreadCount)}
          description="Need attention"
          icon={BellRing}
          tone="orange"
        />

        <StatCard
          title="Read"
          value={String(readCount)}
          description="Already handled"
          icon={CheckCircle2}
          tone="green"
        />

        <StatCard
          title="Visible Results"
          value={String(filteredNotifications.length)}
          description="Current search"
          icon={Search}
          tone="blue"
        />

        <StatCard
          title="Filter Mode"
          value={unreadOnly ? "Unread" : "All"}
          description="Current view"
          icon={Filter}
          tone="navy"
        />

        <StatCard
          title="Current Page"
          value={String(meta?.page ?? page)}
          description="Pagination"
          icon={Clock3}
          tone="blue"
        />
      </div>

      <GlassCard className="mt-5">
        {/* Header */}
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-[#F5A623]">
              Activity Center
            </p>

            <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
              System notifications
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Monitor new billboard submissions, booking activity, and system
              updates from one organized notification center.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <button
              type="button"
              onClick={() => setUnreadOnly((value) => !value)}
              className={`flex h-11 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-black shadow-sm transition ${
                unreadOnly
                  ? "bg-[#F5A623] text-[#071527]"
                  : "border border-white/80 bg-white/80 text-[#122B4E] hover:bg-[#F5A623]/15"
              }`}
            >
              <Filter className="h-4 w-4" />
              {unreadOnly ? "Showing unread" : "Show unread only"}
            </button>

            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={markAllReadMutation.isPending}
              className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {markAllReadMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="h-4 w-4" />
              )}
              Mark all read
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/70 px-4 py-3.5 shadow-sm transition focus-within:border-[#F5A623]/50 focus-within:bg-white/90">
          <Search className="h-5 w-5 shrink-0 text-slate-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title, message, type, or entity..."
            className="w-full bg-transparent text-sm font-medium text-[#071527] outline-none placeholder:text-slate-400"
          />
        </div>

        {/* Content */}
        <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-white/80 bg-white/55">
          {notificationsQuery.isLoading && (
            <div className="flex min-h-72 items-center justify-center px-6">
              <div className="flex items-center gap-3 rounded-3xl border border-white/80 bg-white px-5 py-4 shadow-sm">
                <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
                <p className="text-sm font-bold text-[#122B4E]">
                  Loading notifications...
                </p>
              </div>
            </div>
          )}

          {notificationsQuery.isError && (
            <div className="flex min-h-72 items-center justify-center px-6 text-center">
              <div>
                <h3 className="text-xl font-black text-[#071527]">
                  Could not load notifications
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Make sure the backend is running and your Super Admin token is
                  valid.
                </p>
              </div>
            </div>
          )}

          {!notificationsQuery.isLoading &&
            !notificationsQuery.isError &&
            filteredNotifications.length === 0 && (
              <div className="flex min-h-72 items-center justify-center px-6 text-center">
                <div>
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
                    <Inbox className="h-7 w-7" />
                  </div>

                  <h3 className="mt-4 text-xl font-black text-[#071527]">
                    No notifications found
                  </h3>

                  <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                    New billboard submissions, booking requests, and platform
                    activity will appear here.
                  </p>
                </div>
              </div>
            )}

          {!notificationsQuery.isLoading &&
            !notificationsQuery.isError &&
            filteredNotifications.length > 0 && (
              <div className="divide-y divide-slate-100">
                {filteredNotifications.map((notification) => (
                  <NotificationRow
                    key={notification.id}
                    notification={notification}
                    isPending={markReadMutation.isPending}
                    onMarkRead={() => handleMarkRead(notification)}
                  />
                ))}
              </div>
            )}
        </div>
      </GlassCard>
    </DashboardShell>
  );
}

function NotificationRow({
  notification,
  isPending,
  onMarkRead,
}: {
  notification: Notification;
  isPending: boolean;
  onMarkRead: () => void;
}) {
  const isUnread = !notification.isRead;

  return (
    <div
      className={`grid gap-4 p-4 transition duration-300 md:grid-cols-[auto_1fr_auto] md:items-center sm:p-5 ${
        isUnread ? "bg-[#F5A623]/[0.07]" : "bg-white/35"
      }`}
    >
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm ${
          isUnread ? "bg-[#F5A623] text-[#071527]" : "bg-[#122B4E] text-white"
        }`}
      >
        {isUnread ? (
          <BellRing className="h-5 w-5" />
        ) : (
          <Bell className="h-5 w-5" />
        )}
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-black text-[#071527]">
            {notification.title || getFallbackTitle(notification.type)}
          </h3>

          {isUnread && (
            <span className="rounded-full bg-[#F5A623]/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#122B4E]">
              New
            </span>
          )}

          {notification.type && (
            <span className="rounded-full bg-[#122B4E]/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#122B4E]">
              {notification.type}
            </span>
          )}
        </div>

        <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
          {notification.message || "No message provided."}
        </p>

        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs font-bold text-slate-400">
          <span>ID: {notification.id.slice(0, 8)}</span>
          <span>{formatDateTime(notification.createdAt)}</span>
          {notification.entityType && <span>{notification.entityType}</span>}
        </div>
      </div>

      <div className="flex md:justify-end">
        <button
          type="button"
          onClick={onMarkRead}
          disabled={!isUnread || isPending}
          className="flex h-10 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCheck className="h-4 w-4" />
          )}

          {isUnread ? "Mark read" : "Read"}
        </button>
      </div>
    </div>
  );
}

function getFallbackTitle(type?: string) {
  if (!type) return "Notification";

  return type
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

function formatDateTime(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
