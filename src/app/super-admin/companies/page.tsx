"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Edit3,
  Landmark,
  Layers3,
  Loader2,
  Plus,
  Search,
  Trash2,
  Users,
  FileStack,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatCard } from "@/components/ui/StatCard";
import type { Company } from "@/types/company";
import {
  useCompaniesQuery,
  useDeleteCompanyMutation,
} from "@/features/companies/companies.hooks";
import { CompanyFormModal } from "@/features/companies/components/CompanyFormModal";

function CompanyServicesBadges({ company }: { company: Company }) {
  const services = company.serviceTypes ?? [];

  if (services.length === 0) {
    return (
      <div className="flex flex-wrap gap-2">
        <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-black text-red-600">
          NO SERVICE
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {services.map((service) => (
        <span
          key={service}
          className={`rounded-full px-3 py-1 text-xs font-black ${
            service === "EXHIBITIONS"
              ? "bg-[#2D4F7F]/10 text-[#2D4F7F]"
              : "bg-[#F5A623]/15 text-[#122B4E]"
          }`}
        >
          {service}
        </span>
      ))}
    </div>
  );
}

function CompanyLogoAvatar({ company }: { company: Company }) {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white text-[#122B4E] shadow-sm">
      {company.logoUrl ? (
        <img
          src={company.logoUrl}
          alt={`${company.name} logo`}
          className="h-full w-full object-contain p-1.5"
        />
      ) : (
        <Building2 className="h-5 w-5" />
      )}
    </div>
  );
}

export default function SuperAdminCompaniesPage() {
  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);

  const [serviceFilter, setServiceFilter] = useState<
    "ALL" | "BILLBOARDS" | "EXHIBITIONS"
  >("ALL");

  const companiesQuery = useCompaniesQuery({
    page,
    limit: 20,
    serviceType: serviceFilter === "ALL" ? undefined : serviceFilter,
  });

  const deleteMutation = useDeleteCompanyMutation();

  const companies = companiesQuery.data?.data ?? [];
  const meta = companiesQuery.data?.meta;

  const filteredCompanies = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return companies;

    return companies.filter((company) => {
      return (
        company.name?.toLowerCase().includes(value) ||
        company.email?.toLowerCase().includes(value) ||
        company.phone?.toLowerCase().includes(value)
      );
    });
  }, [companies, search]);

  const activeCompanies = companies.filter(
    (company) => company.status === "ACTIVE" || !company.status,
  ).length;

  const companiesWithEmail = companies.filter(
    (company) => company.email,
  ).length;

  const companiesWithLogo = companies.filter(
    (company) => company.logoUrl,
  ).length;

  const billboardCompanies = companies.filter((company) =>
    company.serviceTypes?.includes("BILLBOARDS"),
  ).length;

  const exhibitionCompanies = companies.filter((company) =>
    company.serviceTypes?.includes("EXHIBITIONS"),
  ).length;

  function openCreateModal() {
    setSelectedCompany(null);
    setIsFormOpen(true);
  }

  function openEditModal(company: Company) {
    setSelectedCompany(company);
    setIsFormOpen(true);
  }

  async function handleDelete(company: Company) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${company.name}"?`,
    );

    if (!confirmed) return;

    await deleteMutation.mutateAsync(company.id);
  }

  return (
    <DashboardShell
      variant="super-admin"
      title="Companies"
      description="Create, monitor, and manage billboard and exhibition partner companies on Sela."
    >
      <CompanyFormModal
        open={isFormOpen}
        company={selectedCompany}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedCompany(null);
        }}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          title="Total Companies"
          value={String(meta?.total ?? companies.length)}
          description="Media partners"
          icon={Building2}
          tone="navy"
        />

        <StatCard
          title="Active"
          value={String(activeCompanies)}
          description="Currently operating"
          icon={CheckCircle2}
          tone="green"
        />

        <StatCard
          title="Billboard Partners"
          value={String(billboardCompanies)}
          description="BILLBOARDS service"
          icon={Layers3}
          tone="orange"
        />

        <StatCard
          title="Exhibition Partners"
          value={String(exhibitionCompanies)}
          description="EXHIBITIONS service"
          icon={Landmark}
          tone="blue"
        />

        <StatCard
          title="With Logo"
          value={String(companiesWithLogo)}
          description="Companies with uploaded logo"
          icon={FileStack}
          tone="orange"
        />

        <StatCard
          title="Contactable"
          value={String(companiesWithEmail)}
          description="Companies with email"
          icon={Users}
          tone="navy"
        />
      </div>

      <GlassCard className="mt-5">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-[#F5A623]">
              Partner Companies
            </p>

            <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
              Manage companies
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Organize companies, monitor partner data, control service access,
              and keep each partner profile visually branded with its company
              logo.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] sm:w-fit"
          >
            <Plus className="h-4 w-4" />
            New Company
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            {
              label: "All companies",
              value: "ALL",
              description: "Show every partner",
            },
            {
              label: "Billboards",
              value: "BILLBOARDS",
              description: "Outdoor ads partners",
            },
            {
              label: "Exhibitions",
              value: "EXHIBITIONS",
              description: "Exhibition service partners",
            },
          ].map((item) => {
            const active = serviceFilter === item.value;

            return (
              <button
                key={item.value}
                type="button"
                onClick={() =>
                  setServiceFilter(
                    item.value as "ALL" | "BILLBOARDS" | "EXHIBITIONS",
                  )
                }
                className={`rounded-2xl border px-4 py-3 text-left transition ${
                  active
                    ? "border-[#122B4E] bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/15"
                    : "border-white/80 bg-white/70 text-[#122B4E] hover:border-[#F5A623]/60 hover:bg-white"
                }`}
              >
                <p className="text-sm font-black">{item.label}</p>

                <p
                  className={`mt-1 text-xs font-semibold ${
                    active ? "text-white/65" : "text-slate-500"
                  }`}
                >
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/70 px-4 py-3.5 shadow-sm transition focus-within:border-[#F5A623]/50 focus-within:bg-white/90">
          <Search className="h-5 w-5 shrink-0 text-slate-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by company name, email, or phone..."
            className="w-full bg-transparent text-sm font-medium text-[#071527] outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-white/80 bg-white/55">
          {companiesQuery.isLoading && (
            <div className="flex min-h-72 items-center justify-center px-6">
              <div className="flex items-center gap-3 rounded-3xl border border-white/80 bg-white px-5 py-4 shadow-sm">
                <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
                <p className="text-sm font-bold text-[#122B4E]">
                  Loading companies...
                </p>
              </div>
            </div>
          )}

          {companiesQuery.isError && (
            <div className="flex min-h-72 items-center justify-center px-6 text-center">
              <div>
                <h3 className="text-xl font-black text-[#071527]">
                  Could not load companies
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Make sure the backend is running and the Super Admin token is
                  valid.
                </p>
              </div>
            </div>
          )}

          {!companiesQuery.isLoading &&
            !companiesQuery.isError &&
            filteredCompanies.length === 0 && (
              <div className="flex min-h-72 items-center justify-center px-6 text-center">
                <div>
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
                    <Building2 className="h-7 w-7" />
                  </div>

                  <h3 className="mt-4 text-xl font-black text-[#071527]">
                    No companies found
                  </h3>

                  <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                    Try a different search term or create a new partner company.
                  </p>
                </div>
              </div>
            )}

          {!companiesQuery.isLoading &&
            !companiesQuery.isError &&
            filteredCompanies.length > 0 && (
              <>
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full min-w-[980px] text-left">
                    <thead>
                      <tr className="border-b border-slate-100 bg-[#F7F8FA]/85">
                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Company
                        </th>

                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Contact
                        </th>

                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Services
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
                      {filteredCompanies.map((company) => (
                        <tr
                          key={company.id}
                          className="border-b border-slate-100 transition hover:bg-white/80 last:border-b-0"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <CompanyLogoAvatar company={company} />

                              <div>
                                <p className="font-black text-[#071527]">
                                  {company.name}
                                </p>

                                <p className="mt-1 text-xs text-slate-500">
                                  ID: {company.id.slice(0, 8)}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm font-bold text-[#122B4E]">
                              {company.email}
                            </p>

                            <p className="mt-1 text-sm text-slate-500">
                              {company.phone || "No phone"}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <CompanyServicesBadges company={company} />
                          </td>

                          <td className="px-5 py-4">
                            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-black text-emerald-700">
                              {company.status || "ACTIVE"}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(company)}
                                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-sm"
                                aria-label="Edit company"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDelete(company)}
                                disabled={deleteMutation.isPending}
                                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-red-100 bg-red-50 text-red-500 transition hover:-translate-y-0.5 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                                aria-label="Delete company"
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

                <div className="grid gap-3 p-3 lg:hidden">
                  {filteredCompanies.map((company) => (
                    <div
                      key={company.id}
                      className="rounded-[1.5rem] border border-white/80 bg-white/75 p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <CompanyLogoAvatar company={company} />

                          <div className="min-w-0">
                            <h3 className="truncate font-black text-[#071527]">
                              {company.name}
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                              ID: {company.id.slice(0, 8)}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-black text-emerald-700">
                          {company.status || "ACTIVE"}
                        </span>
                      </div>

                      <div className="mt-4 space-y-2 rounded-2xl bg-slate-50/80 p-3">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                            Email
                          </p>

                          <p className="mt-1 break-all text-sm font-semibold text-[#122B4E]">
                            {company.email}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                            Phone
                          </p>

                          <p className="mt-1 text-sm text-slate-600">
                            {company.phone || "No phone"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <CompanyServicesBadges company={company} />
                      </div>

                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(company)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#122B4E] transition hover:border-[#F5A623]"
                        >
                          <Edit3 className="h-4 w-4" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(company)}
                          disabled={deleteMutation.isPending}
                          className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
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
