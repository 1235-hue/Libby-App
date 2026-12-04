import * as SecureStore from "expo-secure-store";
import type { Publication } from "../types";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "";
const ACCESS_TOKEN_KEY = "libbyapp.access-token";
const REFRESH_TOKEN_KEY = "libbyapp.refresh-token";

export const isApiConfigured = API_BASE_URL.length > 0;

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user?: {
    id: string;
    username: string;
    email: string;
    profile?: { displayName: string };
  };
}

export interface ApiUserProfileRecord {
  id: string;
  userId: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  countryCode: string | null;
  websiteUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiAuthor {
  id: string;
  userId: string | null;
  name: string;
  slug: string;
  bio: string | null;
  countryCode: string | null;
  websiteUrl: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { followers: number; publications: number };
}

export interface ApiPublicationRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  type: string;
  status: string;
  languageCode: string;
  publishedAt: string | null;
  pageCount: number | null;
  estimatedMinutes: number | null;
  isbn: string | null;
  priceMinor: number | null;
  currency: string | null;
  createdAt: string;
  updatedAt: string;
  authors: Array<{ author: Pick<ApiAuthor, "id" | "name" | "slug"> }>;
  media: Array<{ url: string }>;
}

export interface ApiPublicationDetail extends ApiPublicationRecord {
  language: { code: string; name: string };
  categories: Array<{ category: { name: string; slug: string } }>;
  chapters: Array<{ id: string; title: string; position: number; wordCount: number | null }>;
}

export interface ApiPlaylistSummary {
  id: string;
  ownerId: string;
  name: string;
  description: string | null;
  visibility: "PUBLIC" | "PRIVATE";
  createdAt: string;
  updatedAt: string;
  owner?: { id: string; username: string };
  _count?: { items?: number; followers: number };
}

export interface ApiPlaylistDetail extends ApiPlaylistSummary {
  items: Array<{
    publicationId: string;
    position: number;
    publication: ApiPublicationRecord;
  }>;
}

export interface ApiPlaylistItem {
  playlistId: string;
  publicationId: string;
  position: number;
  addedAt: string;
}

export interface ApiReaderFollow {
  followerId: string;
  followingId: string;
  createdAt: string;
}

export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  parent: Pick<ApiCategory, "id" | "name" | "slug"> | null;
  createdAt: string;
  _count: { publications: number };
}

export interface ApiLibraryEntry {
  id: string;
  userId: string;
  publicationId: string;
  addedAt: string;
  publication?: ApiPublicationRecord;
}

export interface ApiReadingProgress {
  id: string;
  userId: string;
  publicationId: string;
  currentChapterId: string | null;
  currentPage?: number | null;
  percentComplete: number | string;
  startedAt: string;
  lastReadAt: string;
  updatedAt: string;
  publication?: { id: string; slug: string; title: string };
  currentChapter?: { id: string; title: string; position: number } | null;
}

export interface UpdateProgressInput {
  currentPage?: number;
  percentComplete: number;
}

export interface PageRequest {
  page?: number;
  limit?: number;
  search?: string;
}

export type ApiPublicationType = "BOOK" | "ARTICLE" | "RESEARCH" | "SERIAL";

export interface ApiUserProfile {
  id: string;
  username: string;
  email: string;
  createdAt: string;
  profile: {
    displayName: string;
    bio: string | null;
    avatarUrl: string | null;
    countryCode: string | null;
    websiteUrl: string | null;
  } | null;
  preferences: {
    languageCode: string;
    profileVisibility: string;
    activityVisibility: string;
    emailNotifications: boolean;
  } | null;
}

function mapPublicationDetail(detail: ApiPublicationDetail): Publication {
  const firstAuthor = detail.authors[0]?.author;
  const kind: Publication["kind"] =
    detail.type === "BOOK" || detail.type === "SERIAL"
      ? "Book"
      : detail.type === "ARTICLE"
        ? "Article"
        : "Research";
  return {
    id: detail.slug,
    title: detail.title,
    author: firstAuthor?.name ?? "Independent creator",
    authorId: firstAuthor?.id ?? "",
    kind,
    category: detail.categories[0]?.category.name ?? "Uncategorized",
    language: detail.language.name,
    minutes: detail.estimatedMinutes ?? 0,
    price: detail.priceMinor && detail.priceMinor > 0 ? "Premium" : "Free",
    description: detail.description ?? "",
    cover: detail.media[0]?.url ?? "",
  };
}

async function saveSession(session: AuthSession): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, session.accessToken),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, session.refreshToken),
  ]);
}

export async function clearSession(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);
}

async function refreshSession(): Promise<string | null> {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  if (!refreshToken) return null;

  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  if (!response.ok) {
    await clearSession();
    return null;
  }

  const session: AuthSession = await response.json();
  await saveSession(session);
  return session.accessToken;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  retryAfterRefresh = true,
): Promise<T> {
  if (!isApiConfigured) {
    throw new Error("Set EXPO_PUBLIC_API_URL to connect to the LibbyApp API.");
  }

  const accessToken = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });

  if (response.status === 401 && retryAfterRefresh) {
    const refreshedAccessToken = await refreshSession();
    if (refreshedAccessToken) return request<T>(path, init, false);
  }

  if (!response.ok) {
    const body = (await response.json()) as { message?: string | string[] };
    const message = Array.isArray(body.message) ? body.message.join(", ") : body.message;
    throw new Error(message ?? `Request failed with status ${response.status}.`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function login(email: string, password: string): Promise<AuthSession> {
  const session = await request<AuthSession>(
    "/auth/login",
    { method: "POST", body: JSON.stringify({ email, password }) },
    false,
  );
  await saveSession(session);
  return session;
}

export async function register(input: {
  email: string;
  username: string;
  password: string;
  displayName: string;
}): Promise<AuthSession> {
  const session = await request<AuthSession>(
    "/auth/register",
    { method: "POST", body: JSON.stringify(input) },
    false,
  );
  await saveSession(session);
  return session;
}

export async function logout(): Promise<void> {
  const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  try {
    if (refreshToken) {
      await request("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      });
    }
  } finally {
    await clearSession();
  }
}

export const api = {
  listPublications(filters: {
    search?: string;
    category?: string;
    type?: ApiPublicationType;
    language?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<Publication[]> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    return request<Publication[]>(`/publications${params.size ? `?${params}` : ""}`);
  },
  async getPublication(identifier: string): Promise<Publication> {
    const detail = await request<ApiPublicationDetail>(
      `/publications/${encodeURIComponent(identifier)}`,
    );
    return mapPublicationDetail(detail);
  },
  listAuthors(query: PageRequest = {}): Promise<Paginated<ApiAuthor>> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    const suffix = params.size ? `?${params}` : "";
    return request<Paginated<ApiAuthor>>(`/authors${suffix}`);
  },
  getAuthor(slug: string): Promise<ApiAuthor> {
    return request<ApiAuthor>(`/authors/${encodeURIComponent(slug)}`);
  },
  listCategories(query: PageRequest = {}): Promise<Paginated<ApiCategory>> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    return request<Paginated<ApiCategory>>(`/categories${params.size ? `?${params}` : ""}`);
  },
  getProfile(): Promise<ApiUserProfile> {
    return request<ApiUserProfile>("/users/me");
  },
  updateProfile(input: {
    displayName?: string;
    bio?: string;
    avatarUrl?: string;
  }): Promise<ApiUserProfileRecord> {
    return request<ApiUserProfileRecord>("/users/me/profile", {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },
  followReader(id: string): Promise<ApiReaderFollow> {
    return request<ApiReaderFollow>(`/users/${encodeURIComponent(id)}/follow`, { method: "POST" });
  },
  unfollowReader(id: string): Promise<{ success: true }> {
    return request<{ success: true }>(`/users/${encodeURIComponent(id)}/follow`, { method: "DELETE" });
  },
  listPlaylists(query: PageRequest = {}): Promise<Paginated<ApiPlaylistSummary>> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    return request<Paginated<ApiPlaylistSummary>>(`/playlists${params.size ? `?${params}` : ""}`);
  },
  getPlaylist(id: string): Promise<ApiPlaylistDetail> {
    return request<ApiPlaylistDetail>(`/playlists/${encodeURIComponent(id)}`);
  },
  getMyPlaylist(id: string): Promise<ApiPlaylistDetail> {
    return request<ApiPlaylistDetail>(`/playlists/mine/${encodeURIComponent(id)}`);
  },
  listMyPlaylists(query: PageRequest = {}): Promise<Paginated<ApiPlaylistSummary>> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    return request<Paginated<ApiPlaylistSummary>>(`/playlists/mine/list${params.size ? `?${params}` : ""}`);
  },
  addPlaylistItem(playlistId: string, publicationId: string): Promise<ApiPlaylistItem> {
    return request<ApiPlaylistItem>(`/playlists/${encodeURIComponent(playlistId)}/items/${encodeURIComponent(publicationId)}`, { method: "POST" });
  },
  removePlaylistItem(playlistId: string, publicationId: string): Promise<{ success: true }> {
    return request<{ success: true }>(`/playlists/${encodeURIComponent(playlistId)}/items/${encodeURIComponent(publicationId)}`, { method: "DELETE" });
  },
  createPlaylist(input: {
    name: string;
    description?: string;
    visibility?: "PUBLIC" | "PRIVATE";
  }): Promise<ApiPlaylistSummary> {
    return request<ApiPlaylistSummary>("/playlists", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  getLibrary(): Promise<Paginated<ApiLibraryEntry>> {
    return request<Paginated<ApiLibraryEntry>>("/library");
  },
  savePublication(publicationId: string): Promise<ApiLibraryEntry> {
    return request<ApiLibraryEntry>("/library", {
      method: "POST",
      body: JSON.stringify({ publicationId }),
    });
  },
  removePublication(publicationId: string): Promise<{ success: true }> {
    return request<{ success: true }>(`/library/${encodeURIComponent(publicationId)}`, { method: "DELETE" });
  },
  getReadingProgress(): Promise<Paginated<ApiReadingProgress>> {
    return request<Paginated<ApiReadingProgress>>("/reading-progress");
  },
  updateReadingProgress(
    publicationId: string,
    progress: UpdateProgressInput,
  ): Promise<ApiReadingProgress> {
    const { currentPage, percentComplete } = progress;
    return request<ApiReadingProgress>(
      `/reading-progress/${encodeURIComponent(publicationId)}`,
      { method: "PUT", body: JSON.stringify({ currentPage, percentComplete }) },
    );
  },
};
