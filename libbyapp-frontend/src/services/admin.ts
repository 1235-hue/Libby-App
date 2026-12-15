import axios from "axios";
import { getAccessToken } from "./auth";

export type AdminUserRole = "READER" | "AUTHOR" | "ORGANIZATION" | "ADMIN";

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: AdminUserRole;
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  createdAt: string;
  profile: { displayName: string } | null;
}

export interface AdminUserPage {
  data: AdminUser[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  timeout: 10_000,
  withCredentials: true,
});

function authHeaders() {
  const accessToken = getAccessToken();
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
}

export async function listAdminUsers(input: {
  page: number;
  limit: number;
  search?: string;
}): Promise<AdminUserPage> {
  const response = await client.get<AdminUserPage>("/admin/users", {
    params: input,
    headers: authHeaders(),
  });
  return response.data;
}

export async function promoteAdminUser(userId: string): Promise<AdminUser> {
  const response = await client.patch<AdminUser>(
    `/admin/users/${encodeURIComponent(userId)}/promote-author`,
    {},
    { headers: authHeaders() },
  );
  return response.data;
}

export async function revokeAdminUser(userId: string): Promise<AdminUser> {
  const response = await client.patch<AdminUser>(
    `/admin/users/${encodeURIComponent(userId)}/revoke-author`,
    {},
    { headers: authHeaders() },
  );
  return response.data;
}
