export type CompanyStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | string;

export type ServiceType = "BILLBOARDS" | "EXHIBITIONS";

export type CompanyServiceSubscription = {
  id: string;
  companyId: string;
  serviceType: ServiceType | string;
  status?: "ACTIVE" | "INACTIVE" | string;
  createdAt?: string;
  updatedAt?: string;
};

export type Company = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  logoUrl?: string | null;

  serviceType?: ServiceType | null;
  serviceTypes?: ServiceType[];
  serviceSubscriptions?: CompanyServiceSubscription[];

  status?: CompanyStatus;
  createdAt?: string;
  updatedAt?: string;
};

export type CompanyAdminInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export type CreateCompanyPayload = {
  name: string;
  email: string;
  phone: string;
  serviceTypes: ServiceType[];
};

export type CreateCompanyWithAdminPayload = CreateCompanyPayload & {
  admin: CompanyAdminInput;
};

export type CreateCompanyWithAdminResponse = {
  company: Company;
  admin: {
    id: string;
    fullName: string;
    email: string;
    phone?: string | null;
    role?: string;
    status?: string;
    companyId?: string;
  };
};

export type UpdateCompanyPayload = Partial<{
  name: string;
  email: string;
  phone: string;
  status: CompanyStatus;
}>;

export type UpdateCompanyServicesPayload = {
  serviceTypes: ServiceType[];
};

export type UpdateCompanyLogoPayload = {
  logoUrl: string | null;
};

export type UploadCompanyLogoResponse = {
  logoUrl: string;
  company?: Company;
};

export type ListCompaniesParams = {
  page?: number;
  limit?: number;
  serviceType?: ServiceType;
};
