export type ExhibitionStatus =
  | "DRAFT"
  | "MAP_IN_PROGRESS"
  | "MAP_CONFIRMED"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "ARCHIVED";

export type ExhibitionBoothStatus = "AVAILABLE" | "BOOKED" | "UNAVAILABLE";

export type ExhibitionBoothShape = "RECTANGLE" | "POLYGON";

export type ExhibitionSetupPricingMode = "FIXED" | "CONTACT";

export type ExhibitionCoordinate = {
  x: number;
  y: number;
};

export type ExhibitionCompany = {
  id: string;
  name: string;
  status?: string;
};

export type ExhibitionAboutCard = {
  id?: string;
  exhibitionId?: string;
  title: string;
  text?: string | null;
  imageUrl?: string | null;
  sortOrder?: number;
  createdAt?: string;
};

export type ExhibitionSector = {
  id?: string;
  exhibitionId?: string;
  title: string;
  text?: string | null;
  imageUrl?: string | null;
  bullets?: string[];
  color?: string | null;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;

  _count?: {
    booths?: number;
  };
};

export type ExhibitionParticipationFeature = {
  id?: string;
  exhibitionId?: string;
  title: string;
  text?: string | null;
  imageUrl?: string | null;
  sortOrder?: number;
  createdAt?: string;
};

export type ExhibitionBoothSetupOption = {
  id: string;
  boothId: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  pricingMode: ExhibitionSetupPricingMode;
  localPrice?: string | number | null;
  internationalPrice?: string | number | null;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
};

export type ExhibitionBooth = {
  id: string;
  exhibitionId: string;
  sectorId?: string | null;
  sector?: ExhibitionSector | null;

  code: string;
  title: string;
  description?: string | null;

  price?: string | number | null;
  localPrice?: string | number | null;
  internationalPrice?: string | number | null;

  /** Legacy fallback used only for old booths without setup options. */
  setupPrice?: string | number | null;

  setupOptions?: ExhibitionBoothSetupOption[];
  currency?: string | null;

  status?: ExhibitionBoothStatus;
  shape?: ExhibitionBoothShape;
  coordinates: ExhibitionCoordinate[];

  effectiveColor?: string | null;
  color?: string | null;
  area?: string | null;
  sortOrder?: number;

  createdAt?: string;
  updatedAt?: string;
};

export type Exhibition = {
  id: string;
  companyId?: string;

  title: string;
  subtitle?: string | null;
  slug?: string | null;
  description?: string | null;

  heroImageUrl?: string | null;
  secondaryHeroImageUrl?: string | null;

  visitorCount?: number | null;
  participantCount?: number | null;
  participationDays?: number | null;

  startsAt?: string | null;
  endsAt?: string | null;

  venueName?: string | null;
  country?: string | null;
  province?: string | null;
  city?: string | null;
  addressText?: string | null;

  status?: ExhibitionStatus;
  rejectionReason?: string | null;
  approvedAt?: string | null;

  mapImageUrl?: string | null;
  mapPdfUrl?: string | null;
  mapConfirmedAt?: string | null;

  createdAt?: string;
  updatedAt?: string;

  company?: ExhibitionCompany | null;
  aboutCards?: ExhibitionAboutCard[];
  sectors?: ExhibitionSector[];
  participationFeatures?: ExhibitionParticipationFeature[];
  booths?: ExhibitionBooth[];

  _count?: {
    aboutCards?: number;
    sectors?: number;
    participationFeatures?: number;
    booths?: number;
  };
};

export type ListExhibitionsParams = {
  page?: number;
  limit?: number;
};

export type ListExhibitionBoothsParams = {
  page?: number;
  limit?: number;
  sectorId?: string;
};

export type ListExhibitionSectorsParams = {
  page?: number;
  limit?: number;
};

export type CreateExhibitionPayload = {
  title: string;
  subtitle?: string;
  description?: string;
  heroImageUrl?: string;
  secondaryHeroImageUrl?: string;
  visitorCount?: number;
  participantCount?: number;
  participationDays?: number;
  startsAt?: string;
  endsAt?: string;
  venueName?: string;
  country?: string;
  province?: string;
  city?: string;
  addressText?: string;
  aboutCards?: Array<{
    title: string;
    text?: string;
    imageUrl?: string;
    sortOrder?: number;
  }>;
  sectors?: Array<{
    title: string;
    text?: string;
    imageUrl?: string;
    bullets?: string[];
    color?: string;
    sortOrder?: number;
  }>;
  participationFeatures?: Array<{
    title: string;
    text?: string;
    imageUrl?: string;
    sortOrder?: number;
  }>;
};

export type UpdateExhibitionPayload = Partial<
  Omit<CreateExhibitionPayload, "sectors">
>;

export type CreateExhibitionMultipartPayload = {
  metadata: CreateExhibitionPayload;
  heroImage?: File | null;
  secondaryHeroImage?: File | null;
};

export type UpdateExhibitionMultipartPayload = {
  metadata: UpdateExhibitionPayload;
  heroImage?: File | null;
  secondaryHeroImage?: File | null;
};

export type CreateExhibitionSectorPayload = {
  title: string;
  text?: string;
  imageUrl?: string;
  bullets?: string[];
  color?: string;
  sortOrder?: number;
};

export type UpdateExhibitionSectorPayload =
  Partial<CreateExhibitionSectorPayload>;

export type UpdateExhibitionMapFilesPayload = {
  mapImageUrl?: string | null;
  mapPdfUrl?: string | null;
};

export type CreateExhibitionBoothPayload = {
  sectorId?: string | null;
  code: string;
  title: string;
  description?: string;
  localPrice?: number;
  internationalPrice?: number;
  /** Legacy fallback. New setup pricing uses setup options. */
  setupPrice?: number;
  currency?: string;
  status?: ExhibitionBoothStatus;
  shape: ExhibitionBoothShape;
  coordinates: ExhibitionCoordinate[];
  color?: string;
  area?: string;
  sortOrder?: number;
};

export type UpdateExhibitionBoothPayload =
  Partial<CreateExhibitionBoothPayload>;

export type CreateExhibitionBoothSetupOptionPayload = {
  title: string;
  description?: string;
  imageUrl?: string;
  pricingMode: ExhibitionSetupPricingMode;
  localPrice?: number;
  internationalPrice?: number;
  isDefault?: boolean;
  isActive?: boolean;
  sortOrder?: number;
};

export type UpdateExhibitionBoothSetupOptionPayload =
  Partial<CreateExhibitionBoothSetupOptionPayload>;

export type CreateExhibitionBoothsBulkPayload = {
  booths: CreateExhibitionBoothPayload[];
};

export type UpdateExhibitionBoothBulkItemPayload =
  UpdateExhibitionBoothPayload & {
    id: string;
  };

export type UpdateExhibitionBoothsBulkPayload = {
  booths: UpdateExhibitionBoothBulkItemPayload[];
};

export type DeleteExhibitionBoothsBulkPayload = {
  boothIds: string[];
};

export type BulkExhibitionBoothsResponse =
  | ExhibitionBooth[]
  | {
      created?: ExhibitionBooth[];
      updated?: ExhibitionBooth[];
      deleted?: string[];
      booths?: ExhibitionBooth[];
    };
