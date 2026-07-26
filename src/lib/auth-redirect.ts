import { getDashboardRouteByRole, routes } from "@/constants/routes";
import {
  getUserServiceTypes,
  hasCompanyService,
} from "@/lib/company-service-access";

import type { User } from "@/types/user";

const LOCAL_ORIGIN = "https://sela.local";

export function sanitizeInternalRedirect(
  redirect?: string | null,
): string | null {
  if (!redirect) {
    return null;
  }

  if (
    !redirect.startsWith("/") ||
    redirect.startsWith("//") ||
    redirect.includes("\\")
  ) {
    return null;
  }

  try {
    const url = new URL(redirect, LOCAL_ORIGIN);

    if (url.origin !== LOCAL_ORIGIN) {
      return null;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

export function getSafePortalRedirect({
  redirect,
  user,
}: {
  redirect?: string | null;
  user: User;
}) {
  const safeRedirect = sanitizeInternalRedirect(redirect);
  const role = user.role;
  const serviceTypes = getUserServiceTypes(user);

  const homeRoute = getDashboardRouteByRole(role, serviceTypes);

  if (!safeRedirect) {
    return homeRoute;
  }

  const pathname = new URL(safeRedirect, LOCAL_ORIGIN).pathname;

  if (role === "SUPER_ADMIN") {
    if (pathname.startsWith("/super-admin")) {
      return safeRedirect;
    }

    return routes.superAdmin.overview;
  }

  if (role === "COMPANY_ADMIN") {
    const canUseBillboards = hasCompanyService(serviceTypes, "BILLBOARDS");

    const canUseExhibitions = hasCompanyService(serviceTypes, "EXHIBITIONS");

    const billboardRoutes = [
      routes.partner.billboards,
      routes.partner.offers,
      routes.partner.bookings,
      routes.partner.availability,
      routes.partner.installers,
      routes.partner.installationUnits,
      routes.partner.media,
    ];

    const exhibitionRoutes = [
      routes.partner.exhibitions,
      routes.partner.exhibitionBookings,
    ];

    if (billboardRoutes.some((route) => pathname.startsWith(route))) {
      return canUseBillboards ? safeRedirect : homeRoute;
    }

    if (exhibitionRoutes.some((route) => pathname.startsWith(route))) {
      return canUseExhibitions ? safeRedirect : homeRoute;
    }

    if (pathname.startsWith("/partner")) {
      return homeRoute;
    }

    return homeRoute;
  }

  if (role === "INSTALLER") {
    if (pathname.startsWith("/installer")) {
      return safeRedirect;
    }

    return routes.installer.assignments;
  }

  return homeRoute;
}

export function getSafeCustomerRedirect(redirect?: string | null) {
  const safeRedirect = sanitizeInternalRedirect(redirect);

  if (!safeRedirect) {
    return "/billboards";
  }

  const pathname = new URL(safeRedirect, LOCAL_ORIGIN).pathname;

  const isAllowed =
    pathname === "/billboards" ||
    pathname.startsWith("/billboards/") ||
    pathname === routes.customer.bookings ||
    pathname.startsWith(`${routes.customer.bookings}/`);

  return isAllowed ? safeRedirect : "/billboards";
}

export function buildCustomerPostAuthRedirect({
  redirect,
  billboardId,
}: {
  redirect?: string | null;
  billboardId?: string | null;
}) {
  const destination = getSafeCustomerRedirect(redirect);

  const safeBillboardId = sanitizeBillboardId(billboardId);

  if (!safeBillboardId) {
    return destination;
  }

  const url = new URL(destination, LOCAL_ORIGIN);

  url.searchParams.set("billboardId", safeBillboardId);

  url.searchParams.set("booking", "1");

  return `${url.pathname}${url.search}${url.hash}`;
}

function sanitizeBillboardId(billboardId?: string | null) {
  if (!billboardId) {
    return null;
  }

  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(billboardId)) {
    return null;
  }

  return billboardId;
}
