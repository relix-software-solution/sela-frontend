import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  ChangeUserPasswordPayload,
  CreateCompanyAdminPayload,
  CreateCustomerPayload,
  ListUsersParams,
  UpdateUserPayload,
  User,
} from "@/types/user";

export async function listUsers(params: ListUsersParams = {}) {
  const response = await api.get<
    | PaginatedResponse<User>
    | User[]
    | { data: PaginatedResponse<User> | User[] }
  >("/users", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });

  const data = unwrapApiData<PaginatedResponse<User> | User[]>(response);

  if (Array.isArray(data)) {
    return {
      data,
      meta: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        total: data.length,
        totalPages: 1,
      },
    };
  }

  return data;
}

export async function getUser(userId: string) {
  const response = await api.get<User | { data: User }>(`/users/${userId}`);
  return unwrapApiData<User>(response);
}

export async function createCompanyAdmin(payload: CreateCompanyAdminPayload) {
  const response = await api.post<User | { data: User }>(
    "/users/company-admins",
    payload,
  );

  return unwrapApiData<User>(response);
}

export async function updateUser(userId: string, payload: UpdateUserPayload) {
  const response = await api.patch<User | { data: User }>(
    `/users/${userId}`,
    payload,
  );

  return unwrapApiData<User>(response);
}

export async function changeUserPassword(
  userId: string,
  payload: ChangeUserPasswordPayload,
) {
  const response = await api.patch(`/users/${userId}/password`, payload);
  return response.data;
}

export async function deleteUser(userId: string) {
  const response = await api.delete(`/users/${userId}`);
  return response.data;
}

export async function createCustomer(payload: CreateCustomerPayload) {
  const response = await api.post("/auth/register/customer", payload);

  return response.data.data;
}
