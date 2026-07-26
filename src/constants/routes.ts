import type { ServiceType } from "@/types/company";

export const routes = {
  login: "/company/login",

  auth: {
    customerLogin: "/customer/login",
    companyLogin: "/company/login",
    adminLogin: "/admin/login",
  },

  customer: {
    bookings: "/customer/bookings",
  },

  superAdmin: {
    overview: "/super-admin",
    companies: "/super-admin/companies",
    users: "/super-admin/users",
    billboards: "/super-admin/billboards",
    offers: "/super-admin/offers",
    exhibitions: "/super-admin/exhibitions",
    exhibitionBookings: "/super-admin/exhibition-bookings",
    bookings: "/super-admin/bookings",
    notifications: "/super-admin/notifications",
  },

  partner: {
    overview: "/partner",
    billboards: "/partner/billboards",
    offers: "/partner/offers",
    exhibitions: "/partner/exhibitions",
    exhibitionBookings: "/partner/exhibition-bookings",
    bookings: "/partner/bookings",
    availability: "/partner/availability",
    media: "/partner/media",
    installers: "/partner/installers",
    installationUnits: "/partner/installation-units",
  },

  installer: {
    assignments: "/installer/assignments",
  },
} as const;

export function getCompanyPrimaryService(serviceTypes?: ServiceType[] | null) {
  const services = serviceTypes ?? [];

  if (services.includes("EXHIBITIONS")) {
    return "EXHIBITIONS";
  }

  if (services.includes("BILLBOARDS")) {
    return "BILLBOARDS";
  }

  return null;
}

export function getPartnerHomeRoute(serviceTypes?: ServiceType[] | null) {
  const primaryService = getCompanyPrimaryService(serviceTypes);

  if (primaryService === "EXHIBITIONS") {
    return routes.partner.exhibitions;
  }

  if (primaryService === "BILLBOARDS") {
    return routes.partner.billboards;
  }

  return routes.partner.overview;
}

export function getDashboardRouteByRole(
  role?: string | null,
  serviceTypes?: ServiceType[] | null,
) {
  if (role === "SUPER_ADMIN") {
    return routes.superAdmin.overview;
  }

  if (role === "COMPANY_ADMIN") {
    return getPartnerHomeRoute(serviceTypes);
  }

  if (role === "INSTALLER") {
    return routes.installer.assignments;
  }

  if (role === "CUSTOMER") {
    return routes.customer.bookings;
  }

  return "/";
}

export function getLoginRouteByRole(role?: string | null) {
  if (role === "SUPER_ADMIN") {
    return routes.auth.adminLogin;
  }

  if (role === "COMPANY_ADMIN" || role === "INSTALLER") {
    return routes.auth.companyLogin;
  }

  if (role === "CUSTOMER") {
    return routes.auth.customerLogin;
  }

  return routes.auth.companyLogin;
}

export function getLoginRouteForPath(pathname: string) {
  if (pathname.startsWith("/super-admin")) {
    return routes.auth.adminLogin;
  }

  if (pathname.startsWith("/partner") || pathname.startsWith("/installer")) {
    return routes.auth.companyLogin;
  }

  if (pathname.startsWith("/customer")) {
    return routes.auth.customerLogin;
  }

  return routes.auth.companyLogin;
}
