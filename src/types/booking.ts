import type { Billboard } from "./billboard";
import type { User } from "./user";
import type { Offer } from "./offer";

export type BookingRequestStatus =
  | "PENDING_REVIEW"
  | "PARTIALLY_APPROVED"
  | "PARTIALLY_REJECTED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | string;

export type BookingItemStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | string;

export type BookingItemType = "BILLBOARD" | "ROAD_PACKAGE" | "OFFER" | string;

export type CustomerCompanyScope =
  | "LOCAL"
  | "REGIONAL"
  | "INTERNATIONAL"
  | string;

export type CustomerSector = "PRIVATE" | "PUBLIC" | "NGO" | string;

export type BookingRoadPackage = {
  id: string;
  title: string;
  description?: string | null;
  companyId?: string;
  status?: string;
  city?: string | null;
  province?: string | null;
  country?: string | null;
  billboardsCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type BookingItemCompany = {
  id: string;
  name: string;
  status?: string;
};

export type BookingItem = {
  id: string;
  bookingRequestId?: string;
  bookingId?: string;

  itemType: BookingItemType;
  status?: BookingItemStatus;

  billboardId?: string | null;
  billboard?: Billboard | null;

  roadPackageId?: string | null;
  roadPackage?: BookingRoadPackage | null;

  offerId?: string | null;
  offer?: Offer | null;

  companyId?: string | null;
  company?: BookingItemCompany | null;

  startDate: string;
  endDate: string;

  priceSnapshot?: number | string | null;
  currency?: string | null;

  partnerNotes?: string | null;
  rejectionReason?: string | null;

  approvedAt?: string | null;
  rejectedAt?: string | null;

  bookingRequest?: BookingRequest | null;

  createdAt?: string;
  updatedAt?: string;
};

export type BookingRequest = {
  id: string;

  customerId?: string;
  customer?: User | null;

  customerCompany?: string | null;
  customerNotes?: string | null;
  customerCompanyScope?: CustomerCompanyScope | null;
  customerSector?: CustomerSector | null;

  commercialRegistryUrl?: string | null;

  status?: BookingRequestStatus;

  items?: BookingItem[];

  _count?: {
    items?: number;
  };

  createdAt?: string;
  updatedAt?: string;

  /**
   * Old fields kept optional only so older UI code does not crash while we migrate.
   */
  billboardId?: string;
  billboard?: Billboard | null;
  startDate?: string;
  endDate?: string;
  adminNotes?: string | null;
  partnerNotes?: string | null;
};

export type CreateBookingItemPayload =
  | {
      itemType: "BILLBOARD";
      billboardId: string;
      startDate: string;
      endDate: string;
    }
  | {
      itemType: "OFFER";
      offerId: string;
      startDate: string;
      endDate: string;
    }
  | {
      itemType: "ROAD_PACKAGE";
      roadPackageId: string;
      startDate: string;
      endDate: string;
    };

export type CreateCustomerBookingPayload = {
  items: CreateBookingItemPayload[];
  customerCompany: string;
  customerNotes?: string;
  customerCompanyScope?: CustomerCompanyScope;
  customerSector?: CustomerSector;
};

export type CustomerBookingCreativeUpload = {
  billboardId: string;
  creativeImage?: File | null;
  creativeFile?: File | null;
};

export type CreateCustomerBookingMultipartPayload = {
  metadata: CreateCustomerBookingPayload;
  creatives: CustomerBookingCreativeUpload[];
  commercialRegistry?: File | null;
};

export type ListCustomerBookingsParams = {
  page?: number;
  limit?: number;
};

export type ListAdminBookingRequestsParams = {
  page?: number;
  limit?: number;
  status?: BookingRequestStatus;
};

export type ListPartnerBookingItemsParams = {
  page?: number;
  limit?: number;
  status?: BookingItemStatus;
};

export type RejectBookingItemPayload = {
  partnerNotes: string;
};

/**
 * Deprecated old status payload.
 * لا نستخدمه بالفلو الجديد، تركته مؤقتًا فقط لو في مودالات قديمة لسه مستوردة النوع.
 */
export type UpdateBookingStatusPayload = {
  status: BookingRequestStatus;
  adminNotes?: string;
  partnerNotes?: string;
};

export type ListPartnerBookingRequestsParams = ListPartnerBookingItemsParams;

export type InstallationUnitStatus =
  | "PENDING_CREATIVE"
  | "CREATIVE_UPLOADED"
  | "PENDING_INSTALLATION"
  | "ASSIGNED"
  | "INSTALLED"
  | "APPROVED"
  | "REVISION_REQUESTED"
  | string;

export type CustomerInstallationUnit = {
  id: string;

  bookingRequestId?: string | null;
  bookingItemId?: string | null;

  billboardId?: string | null;
  billboard?: Billboard | null;

  status?: InstallationUnitStatus | null;

  creativeImageUrl?: string | null;
  creativeFileUrl?: string | null;

  customerNotes?: string | null;
  companyNotes?: string | null;

  createdAt?: string;
  updatedAt?: string;
};

export type UploadInstallationUnitCreativePayload = {
  installationUnitId: string;
  creativeImage?: File | null;
  creativeFile?: File | null;
  customerNotes?: string;
};

export type PartnerInstallationUnit = CustomerInstallationUnit & {
  assignments?: InstallationAssignment[];
  evidences?: InstallationEvidence[];
};

export type ListPartnerInstallationUnitsParams = {
  page?: number;
  limit?: number;
  status?: string;
};

export type AssignInstallersPayload = {
  installationUnitId: string;
  installerIds: string[];
  notes?: string;
};

export type RequestInstallationRevisionPayload = {
  installationUnitId: string;
  companyNotes: string;
};

export type InstallationAssignmentStatus =
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "APPROVED"
  | "REVISION_REQUIRED"
  | string;

export type InstallationEvidenceType = "IMAGE" | "FILE" | string;

export type InstallationEvidence = {
  id: string;
  assignmentId?: string | null;
  installationAssignmentId?: string | null;
  url: string;
  type?: InstallationEvidenceType | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type InstallationAssignment = {
  id: string;
  installationUnitId?: string | null;
  installerId?: string | null;
  installer?: import("./user").InstallerUser | null;
  installationUnit?: PartnerInstallationUnit | null;
  unit?: PartnerInstallationUnit | null;
  status?: InstallationAssignmentStatus | null;
  notes?: string | null;
  companyNotes?: string | null;
  revisionNotes?: string | null;
  evidence?: InstallationEvidence[];
  evidences?: InstallationEvidence[];
  startedAt?: string | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type InstallerAssignment = InstallationAssignment;

export type ListInstallerAssignmentsParams = {
  page?: number;
  limit?: number;
  status?: string;
};

export type UploadInstallerEvidencePayload = {
  assignmentId: string;
  files: File[];
  notes?: string;
};

/**
 * New customer booking state endpoint.
 * Kept flexible because the backend may return nested objects with slightly different names.
 */
export type CustomerBookingTimelineEvent = {
  id?: string;
  key?: string;
  type?: string;
  stage?: string;
  status?: string;
  title?: string;
  label?: string;
  description?: string;
  message?: string;
  notes?: string | null;
  at?: string | null;
  timestamp?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  completedAt?: string | null;
  isCompleted?: boolean;
  completed?: boolean;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
};

export type CustomerBookingStateEvidence = {
  id?: string;
  url?: string | null;
  imageUrl?: string | null;
  fileUrl?: string | null;
  type?: InstallationEvidenceType | null;
  notes?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  [key: string]: unknown;
};

export type CustomerBookingStateInstallationUnit = CustomerInstallationUnit & {
  currentStage?: string | null;
  creativeStatus?: string | null;
  installationStatus?: string | null;
  evidence?: CustomerBookingStateEvidence[];
  evidences?: CustomerBookingStateEvidence[];
  installationEvidence?: CustomerBookingStateEvidence[];
  assignments?: InstallationAssignment[];
  timeline?: CustomerBookingTimelineEvent[];
  [key: string]: unknown;
};

export type CustomerBookingStateItem = BookingItem & {
  currentStage?: string | null;
  creativeStatus?: string | null;
  installationStatus?: string | null;
  installationUnit?: CustomerBookingStateInstallationUnit | null;
  installationUnits?: CustomerBookingStateInstallationUnit[];
  units?: CustomerBookingStateInstallationUnit[];
  timeline?: CustomerBookingTimelineEvent[];
  [key: string]: unknown;
};

export type CustomerBookingState = {
  id?: string;
  bookingId?: string;
  bookingRequestId?: string;

  status?: BookingRequestStatus | null;
  bookingStatus?: BookingRequestStatus | null;

  currentStage?: string | null;
  currentStep?: string | null;
  stage?: string | null;
  phase?: string | null;

  creativeStatus?: string | null;
  installationStatus?: string | null;

  booking?: BookingRequest | null;
  bookingRequest?: BookingRequest | null;
  request?: BookingRequest | null;

  items?: CustomerBookingStateItem[];
  bookingItems?: CustomerBookingStateItem[];

  installationUnits?: CustomerBookingStateInstallationUnit[];
  units?: CustomerBookingStateInstallationUnit[];

  timeline?: CustomerBookingTimelineEvent[];
  events?: CustomerBookingTimelineEvent[];

  evidence?: CustomerBookingStateEvidence[];
  evidences?: CustomerBookingStateEvidence[];

  [key: string]: unknown;
};
