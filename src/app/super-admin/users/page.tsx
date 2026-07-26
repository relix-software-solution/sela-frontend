"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  KeyRound,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
  UserRound,
  Building2,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatCard } from "@/components/ui/StatCard";
import type { User } from "@/types/user";
import {
  useDeleteUserMutation,
  useUsersQuery,
} from "@/features/users/users.hooks";
import { UserFormModal } from "@/features/users/components/UserFormModal";
import { ChangeUserPasswordModal } from "@/features/users/components/ChangeUserPasswordModal";

export default function SuperAdminUsersPage() {
  const [page] = useState(1);
  const [search, setSearch] = useState("");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const usersQuery = useUsersQuery({
    page,
    limit: 20,
  });

  const deleteMutation = useDeleteUserMutation();

  const users = usersQuery.data?.data ?? [];
  const meta = usersQuery.data?.meta;

  const filteredUsers = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return users;

    return users.filter((user) => {
      return (
        user.fullName?.toLowerCase().includes(value) ||
        user.email?.toLowerCase().includes(value) ||
        user.phone?.toLowerCase().includes(value) ||
        user.role?.toLowerCase().includes(value)
      );
    });
  }, [search, users]);

  const companyAdminsCount = users.filter(
    (user) => user.role === "COMPANY_ADMIN",
  ).length;

  const customersCount = users.filter(
    (user) => user.role === "CUSTOMER",
  ).length;

  const activeUsersCount = users.filter(
    (user) => user.status === "ACTIVE" || !user.status,
  ).length;

  const usersWithCompaniesCount = users.filter(
    (user) => user.company?.name || user.companyId,
  ).length;

  function openCreateModal() {
    setSelectedUser(null);
    setIsFormOpen(true);
  }

  function openEditModal(user: User) {
    setSelectedUser(user);
    setIsFormOpen(true);
  }

  function openPasswordModal(user: User) {
    setSelectedUser(user);
    setIsPasswordModalOpen(true);
  }

  async function handleDelete(user: User) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${user.fullName}"?`,
    );

    if (!confirmed) return;

    await deleteMutation.mutateAsync(user.id);
  }

  return (
    <DashboardShell
      variant="super-admin"
      title="Users"
      description="Manage admins, partner accounts, customers, and account access."
    >
      <UserFormModal
        open={isFormOpen}
        user={selectedUser}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedUser(null);
        }}
      />

      <ChangeUserPasswordModal
        open={isPasswordModalOpen}
        user={selectedUser}
        onClose={() => {
          setIsPasswordModalOpen(false);
          setSelectedUser(null);
        }}
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          title="Total Users"
          value={String(meta?.total ?? users.length)}
          description="System accounts"
          icon={Users}
          tone="navy"
        />

        <StatCard
          title="Company Admins"
          value={String(companyAdminsCount)}
          description="Partner operators"
          icon={UserCog}
          tone="orange"
        />

        <StatCard
          title="Customers"
          value={String(customersCount)}
          description="Booking users"
          icon={UserRound}
          tone="blue"
        />

        <StatCard
          title="Active Users"
          value={String(activeUsersCount)}
          description="Enabled accounts"
          icon={CheckCircle2}
          tone="green"
        />

        <StatCard
          title="Linked Companies"
          value={String(usersWithCompaniesCount)}
          description="Assigned users"
          icon={Building2}
          tone="navy"
        />

        <StatCard
          title="Visible Results"
          value={String(filteredUsers.length)}
          description="Current search"
          icon={Search}
          tone="blue"
        />
      </div>

      <GlassCard className="mt-5">
        {/* Header */}
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-[#F5A623]">
              User Directory
            </p>

            <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
              Manage users
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Create customers, monitor accounts, and maintain secure access
              across the SELA platform.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] sm:w-fit"
          >
            <Plus className="h-4 w-4" />
            New User
          </button>
        </div>

        {/* Search */}
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/70 px-4 py-3.5 shadow-sm transition focus-within:border-[#F5A623]/50 focus-within:bg-white/90">
          <Search className="h-5 w-5 shrink-0 text-slate-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email, phone, or role..."
            className="w-full bg-transparent text-sm font-medium text-[#071527] outline-none placeholder:text-slate-400"
          />
        </div>

        {/* Content */}
        <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-white/80 bg-white/55">
          {usersQuery.isLoading && (
            <div className="flex min-h-72 items-center justify-center px-6">
              <div className="flex items-center gap-3 rounded-3xl border border-white/80 bg-white px-5 py-4 shadow-sm">
                <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
                <p className="text-sm font-bold text-[#122B4E]">
                  Loading users...
                </p>
              </div>
            </div>
          )}

          {usersQuery.isError && (
            <div className="flex min-h-72 items-center justify-center px-6 text-center">
              <div>
                <h3 className="text-xl font-black text-[#071527]">
                  Could not load users
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Make sure the backend is running and your Super Admin token is
                  valid.
                </p>
              </div>
            </div>
          )}

          {!usersQuery.isLoading &&
            !usersQuery.isError &&
            filteredUsers.length === 0 && (
              <div className="flex min-h-72 items-center justify-center px-6 text-center">
                <div>
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
                    <Users className="h-7 w-7" />
                  </div>

                  <h3 className="mt-4 text-xl font-black text-[#071527]">
                    No users found
                  </h3>

                  <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                    Try a different search term or create a new user.
                  </p>
                </div>
              </div>
            )}

          {!usersQuery.isLoading &&
            !usersQuery.isError &&
            filteredUsers.length > 0 && (
              <>
                {/* Desktop Table */}
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full min-w-[1120px] text-left">
                    <thead>
                      <tr className="border-b border-slate-100 bg-[#F7F8FA]/85">
                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          User
                        </th>

                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Contact
                        </th>

                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Role
                        </th>

                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Company
                        </th>

                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Status
                        </th>

                        <th className="px-5 py-4 text-right text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Actions
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredUsers.map((user) => (
                        <tr
                          key={user.id}
                          className="border-b border-slate-100 transition hover:bg-white/80 last:border-b-0"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-sm font-black text-white shadow-sm">
                                {user.fullName?.charAt(0) || "U"}
                              </div>

                              <div>
                                <p className="font-black text-[#071527]">
                                  {user.fullName}
                                </p>

                                <p className="mt-1 text-xs text-slate-500">
                                  ID: {user.id.slice(0, 8)}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm font-bold text-[#122B4E]">
                              {user.email}
                            </p>

                            <p className="mt-1 text-sm text-slate-500">
                              {user.phone || "No phone"}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <span className="rounded-full bg-[#F5A623]/15 px-3 py-1 text-xs font-black text-[#122B4E]">
                              {user.role}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm font-bold text-[#122B4E]">
                              {user.company?.name || user.companyId || "—"}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-black text-emerald-700">
                              {user.status || "ACTIVE"}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(user)}
                                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-sm"
                                aria-label="Edit user"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => openPasswordModal(user)}
                                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-sm"
                                aria-label="Change password"
                              >
                                <KeyRound className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDelete(user)}
                                disabled={deleteMutation.isPending}
                                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-red-100 bg-red-50 text-red-500 transition hover:-translate-y-0.5 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                                aria-label="Delete user"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile / Tablet Cards */}
                <div className="grid gap-3 p-3 lg:hidden">
                  {filteredUsers.map((user) => (
                    <div
                      key={user.id}
                      className="rounded-[1.5rem] border border-white/80 bg-white/75 p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-sm font-black text-white">
                            {user.fullName?.charAt(0) || "U"}
                          </div>

                          <div className="min-w-0">
                            <h3 className="truncate font-black text-[#071527]">
                              {user.fullName}
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                              ID: {user.id.slice(0, 8)}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-black text-emerald-700">
                          {user.status || "ACTIVE"}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-3 rounded-2xl bg-slate-50/80 p-3 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                            Email
                          </p>
                          <p className="mt-1 break-all text-sm font-semibold text-[#122B4E]">
                            {user.email}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                            Phone
                          </p>
                          <p className="mt-1 text-sm text-slate-600">
                            {user.phone || "No phone"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                            Role
                          </p>
                          <div className="mt-1">
                            <span className="rounded-full bg-[#F5A623]/15 px-3 py-1 text-xs font-black text-[#122B4E]">
                              {user.role}
                            </span>
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                            Company
                          </p>
                          <p className="mt-1 text-sm font-semibold text-[#122B4E]">
                            {user.company?.name || user.companyId || "—"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-[#122B4E] transition hover:border-[#F5A623]"
                        >
                          <Edit3 className="h-4 w-4" />
                          <span className="hidden sm:inline">Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openPasswordModal(user)}
                          className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-[#122B4E] transition hover:border-[#F5A623]"
                        >
                          <KeyRound className="h-4 w-4" />
                          <span className="hidden sm:inline">Password</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(user)}
                          disabled={deleteMutation.isPending}
                          className="flex items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm font-bold text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
        </div>
      </GlassCard>
    </DashboardShell>
  );
}
