import type { User } from "@/types/user";

export type LoginPayload = {
  email: string;
  password: string;
};

export type RegisterCustomerPayload = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export type RefreshTokenPayload = {
  refreshToken: string;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken?: string;
  user?: User;
};

export type MeResponse = User;

export type AuthStateRole = User["role"] | null;

export type StaffPortal = "ADMIN" | "COMPANY";
