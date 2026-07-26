import type { CompanyServiceSubscription, ServiceType } from "./company";

export type UserRole =
  | "SUPER_ADMIN"
  | "COMPANY_ADMIN"
  | "CUSTOMER"
  | "INSTALLER";

export type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | string;

export type User = {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  status?: UserStatus;

  companyId?: string | null;

  company?: {
    id: string;
    name: string;
    serviceType?: ServiceType | null;
    serviceTypes?: ServiceType[];
    serviceSubscriptions?: CompanyServiceSubscription[];
    status?: string;
  } | null;

  serviceType?: ServiceType | null;
  serviceTypes?: ServiceType[];
  companyServiceTypes?: ServiceType[];
  serviceSubscriptions?: CompanyServiceSubscription[];

  createdAt?: string;
  updatedAt?: string;
};

export type ListUsersParams = {
  page?: number;
  limit?: number;
};

export type CreateCustomerPayload = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export type CreateCompanyAdminPayload = {
  companyId: string;
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export type UpdateUserPayload = Partial<{
  fullName: string;
  email: string;
  phone: string;
  status: UserStatus;
}>;

export type ChangeUserPasswordPayload = {
  password: string;
};

export type InstallerUser = User & {
  role: "INSTALLER";
};

export type CreateInstallerPayload = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export type UpdateInstallerPayload = Partial<{
  fullName: string;
  email: string;
  phone: string;
  status: UserStatus;
}>;

export type ListInstallersParams = {
  page?: number;
  limit?: number;
};
