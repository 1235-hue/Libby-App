import axios from "axios";

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: "READER" | "AUTHOR" | "ORGANIZATION" | "ADMIN";
  profile?: { displayName: string; avatarUrl?: string | null; bio?: string | null };
}

export interface AuthResult {
  user: AuthUser;
  accessToken: string;
}

export interface RegistrationResult {
  user: AuthUser;
  verificationRequired: true;
  developmentEmailVerificationToken?: string;
}

export interface RecoveryResult {
  success: true;
  message: string;
  developmentResetToken?: string;
  developmentEmailVerificationToken?: string;
}

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  timeout: 10_000,
  withCredentials: true,
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getAuthErrorMessage(error: unknown): string {
  if (axios.isAxiosError<unknown>(error)) {
    const data = error.response?.data;
    if (isRecord(data)) {
      if (Array.isArray(data.errors)) {
        const messages = data.errors.filter(
          (message): message is string => typeof message === "string",
        );
        if (messages.length > 0) return messages.join("; ");
      }
      if (Array.isArray(data.message)) {
        const messages = data.message.filter(
          (message): message is string => typeof message === "string",
        );
        if (messages.length > 0) return messages.join("; ");
      }
      if (typeof data.message === "string") return data.message;
    }
  }
  return error instanceof Error ? error.message : "Authentication failed";
}

const accessStorageKey = "libbyapp.accessToken";
const legacyRefreshStorageKey = "libbyapp.refreshToken";

export function getAccessToken() {
  localStorage.removeItem(legacyRefreshStorageKey);
  return localStorage.getItem(accessStorageKey);
}

function storeSession<T extends { accessToken: string }>(result: T): T {
  localStorage.setItem(accessStorageKey, result.accessToken);
  localStorage.removeItem(legacyRefreshStorageKey);
  return result;
}

export async function register(input: {
  displayName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}) {
  const response = await client.post<RegistrationResult>("/auth/register", input);
  return response.data;
}

export async function login(input: { email: string; password: string }) {
  const response = await client.post<AuthResult>("/auth/login", input);
  return storeSession(response.data);
}

export async function me() {
  const accessToken = getAccessToken();
  if (!accessToken) return null;
  try {
    const response = await client.get<AuthUser>("/auth/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const refreshed = await refreshSession();
      if (refreshed) {
        try {
          const response = await client.get<AuthUser>("/auth/me", {
            headers: { Authorization: `Bearer ${refreshed.accessToken}` },
          });
          return response.data;
        } catch {
          clearSession();
          return null;
        }
      }
      return null;
    }
    clearSession();
    return null;
  }
}

export async function logout() {
  try {
    await client.post("/auth/logout", {});
  } catch {
    // Local state is still cleared if the server session is unavailable.
  }
  clearSession();
}

export async function refreshSession() {
  try {
    const response = await client.post<{ accessToken: string }>("/auth/refresh", {});
    localStorage.setItem(accessStorageKey, response.data.accessToken);
    return response.data;
  } catch {
    clearSession();
    return null;
  }
}

export async function forgotPassword(email: string) {
  const response = await client.post<RecoveryResult>("/auth/forgot-password", { email });
  return response.data;
}

export async function resendVerification(email: string) {
  const response = await client.post<RecoveryResult>("/auth/resend-verification", {
    email,
  });
  return response.data;
}

export async function verifyEmail(token: string) {
  const response = await client.post<{ success: true }>("/auth/verify", { token });
  return response.data;
}

export async function resetPassword(input: {
  token: string;
  password: string;
  confirmPassword: string;
}) {
  const response = await client.post<{ success: boolean }>("/auth/reset-password", input);
  return response.data;
}

export function clearSession() {
  localStorage.removeItem(accessStorageKey);
  localStorage.removeItem(legacyRefreshStorageKey);
}
