import * as SecureStore from "expo-secure-store";
import type { Publication } from "../types";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "";
const ACCESS_TOKEN_KEY = "libbyapp.access-token";
const REFRESH_TOKEN_KEY = "libbyapp.refresh-token";

export const isApiConfigured = API_BASE_URL.length > 0;

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user?: AuthUser;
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

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: "READER" | "AUTHOR" | "ORGANIZATION" | "ADMIN";
  profile?: { displayName: string; avatarUrl?: string | null; bio?: string | null };
}

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: AuthUser["role"];
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  createdAt: string;
  profile: { displayName: string } | null;
}

export interface AdminUserPage {
  data: AdminUser[];
  meta: PaginationMeta;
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
  access: "FREE" | "FREEMIUM" | "PREMIUM";
  categories: Array<{ category: { name: string; slug: string } }>;
  chapters: Array<{ id: string; title: string; position: number; wordCount: number | null }>;
}

export interface ApiReaderChapter {
  id: string;
  title: string;
  position: number;
  wordCount: number | null;
  isFree: boolean;
  accessible: boolean;
}

export interface ApiReaderChapterContent extends ApiReaderChapter {
  body: string | null;
}

export interface ApiChapterList {
  access: "FREE" | "FREEMIUM" | "PREMIUM";
  chapters: ApiReaderChapter[];
}

export interface ApiBookmark {
  id: string;
  publicationId: string;
  chapterId: string | null;
  label: string | null;
  locator: string | null;
  publication: { id: string; slug: string; title: string };
  chapter: { id: string; title: string; position: number } | null;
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
  currentChapterId?: string;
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

export type CreatorBookStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "PUBLISHED"
  | "HIDDEN"
  | "ARCHIVED"
  | "REMOVED";
export type CreatorChapterStatus = "DRAFT" | "PUBLISHED" | "HIDDEN";
export type CreatorBookAccess = "FREE" | "FREEMIUM" | "PREMIUM";

export interface CreatorChapter {
  id: string;
  title: string;
  body: string | null;
  position: number;
  isFree: boolean;
  status: CreatorChapterStatus;
  wordCount: number | null;
  publishedAt: string | null;
}

export interface CreatorBook {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  status: CreatorBookStatus;
  languageCode: string;
  isbn: string | null;
  pageCount: number | null;
  access: CreatorBookAccess;
  priceMinor: number | null;
  currency: string | null;
  publishedAt: string | null;
  chapters: CreatorChapter[];
  media: Array<{ id: string; url: string }>;
  authors: Array<{ author: Pick<ApiAuthor, "id" | "name" | "slug"> }>;
}

export interface CreatorBookInput {
  title: string;
  subtitle?: string | null;
  description?: string | null;
  languageCode?: string;
  isbn?: string | null;
  pageCount?: number | null;
  access?: CreatorBookAccess;
  priceMinor?: number | null;
  currency?: string | null;
}

export interface CreatorChapterInput {
  title: string;
  body?: string | null;
  isFree?: boolean;
}

export function mapPublicationDetail(detail: ApiPublicationDetail): Publication {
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

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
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
    throw new ApiRequestError(
      message ?? `Request failed with status ${response.status}.`,
      response.status,
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export async function getCurrentUser(): Promise<AuthUser> {
  return request<AuthUser>("/auth/me");
}

export async function listAdminUsers(input: {
  page: number;
  limit: number;
  search?: string;
}): Promise<AdminUserPage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return request<AdminUserPage>(`/admin/users?${params.toString()}`);
}

export async function promoteAdminUser(userId: string): Promise<AdminUser> {
  return request<AdminUser>(`/admin/users/${encodeURIComponent(userId)}/promote-author`, {
    method: "PATCH",
    body: JSON.stringify({}),
  });
}

export async function revokeAdminUser(userId: string): Promise<AdminUser> {
  return request<AdminUser>(`/admin/users/${encodeURIComponent(userId)}/revoke-author`, {
    method: "PATCH",
    body: JSON.stringify({}),
  });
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
  confirmPassword: string;
  displayName: string;
}): Promise<RegistrationResult> {
  return request<RegistrationResult>(
    "/auth/register",
    { method: "POST", body: JSON.stringify(input) },
    false,
  );
}

export function verifyEmail(token: string): Promise<{ success: true }> {
  return request<{ success: true }>("/auth/verify", {
    method: "POST",
    body: JSON.stringify({ token }),
  }, false);
}

export function resendVerification(email: string): Promise<RecoveryResult> {
  return request<RecoveryResult>("/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email }),
  }, false);
}

export function forgotPassword(email: string): Promise<RecoveryResult> {
  return request<RecoveryResult>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  }, false);
}

export function resetPassword(input: {
  token: string;
  password: string;
  confirmPassword: string;
}): Promise<{ success: true }> {
  return request<{ success: true }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(input),
  }, false);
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
  getPublicationRecord(identifier: string): Promise<ApiPublicationDetail> {
    return request<ApiPublicationDetail>(
      `/publications/${encodeURIComponent(identifier)}`,
    );
  },
  async getPublication(identifier: string): Promise<Publication> {
    const detail = await request<ApiPublicationDetail>(
      `/publications/${encodeURIComponent(identifier)}`,
    );
    return mapPublicationDetail(detail);
  },
  getPublicationChapters(identifier: string): Promise<ApiChapterList> {
    return request<ApiChapterList>(
      `/publications/${encodeURIComponent(identifier)}/chapters`,
    );
  },
  getChapterContent(identifier: string, chapterId: string): Promise<ApiReaderChapterContent> {
    return request<ApiReaderChapterContent>(
      `/publications/${encodeURIComponent(identifier)}/chapters/${encodeURIComponent(chapterId)}`,
    );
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
  getReadingProgress(query: PageRequest = { page: 1, limit: 100 }): Promise<Paginated<ApiReadingProgress>> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    return request<Paginated<ApiReadingProgress>>(`/reading-progress?${params.toString()}`);
  },
  updateReadingProgress(
    publicationId: string,
    progress: UpdateProgressInput,
  ): Promise<ApiReadingProgress> {
    const { currentChapterId, currentPage, percentComplete } = progress;
    return request<ApiReadingProgress>(
      `/reading-progress/${encodeURIComponent(publicationId)}`,
      { method: "PUT", body: JSON.stringify({ currentChapterId, currentPage, percentComplete }) },
    );
  },
  getBookmarks(): Promise<ApiBookmark[]> {
    return request<ApiBookmark[]>("/bookmarks");
  },
  createBookmark(input: {
    publicationId: string;
    chapterId: string;
    label: string;
    locator: string;
  }): Promise<ApiBookmark> {
    return request<ApiBookmark>("/bookmarks", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  removeBookmark(bookmarkId: string): Promise<{ success: true }> {
    return request<{ success: true }>(`/bookmarks/${encodeURIComponent(bookmarkId)}`, {
      method: "DELETE",
    });
  },
};

function creatorBookPath(bookId?: string) {
  return bookId
    ? `/creator/books/${encodeURIComponent(bookId)}`
    : "/creator/books";
}

export const creatorApi = {
  listBooks(): Promise<CreatorBook[]> {
    return request<CreatorBook[]>(creatorBookPath());
  },
  getBook(bookId: string): Promise<CreatorBook> {
    return request<CreatorBook>(creatorBookPath(bookId));
  },
  createBook(input: CreatorBookInput): Promise<CreatorBook> {
    return request<CreatorBook>(creatorBookPath(), {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  updateBook(bookId: string, input: Partial<CreatorBookInput>): Promise<CreatorBook> {
    return request<CreatorBook>(creatorBookPath(bookId), {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },
  deleteBook(bookId: string): Promise<{ success: true }> {
    return request<{ success: true }>(creatorBookPath(bookId), { method: "DELETE" });
  },
  setBookStatus(
    bookId: string,
    status: "publish" | "hide" | "draft",
  ): Promise<CreatorBook> {
    return request<CreatorBook>(`${creatorBookPath(bookId)}/${status}`, {
      method: "POST",
    });
  },
  createChapter(bookId: string, input: CreatorChapterInput): Promise<CreatorChapter> {
    return request<CreatorChapter>(`${creatorBookPath(bookId)}/chapters`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  updateChapter(
    bookId: string,
    chapterId: string,
    input: Partial<CreatorChapterInput>,
  ): Promise<CreatorChapter> {
    return request<CreatorChapter>(
      `${creatorBookPath(bookId)}/chapters/${encodeURIComponent(chapterId)}`,
      { method: "PATCH", body: JSON.stringify(input) },
    );
  },
  deleteChapter(bookId: string, chapterId: string): Promise<{ success: true }> {
    return request<{ success: true }>(
      `${creatorBookPath(bookId)}/chapters/${encodeURIComponent(chapterId)}`,
      { method: "DELETE" },
    );
  },
  setChapterStatus(
    bookId: string,
    chapterId: string,
    status: "publish" | "hide" | "draft",
  ): Promise<CreatorChapter> {
    return request<CreatorChapter>(
      `${creatorBookPath(bookId)}/chapters/${encodeURIComponent(chapterId)}/${status}`,
      { method: "POST" },
    );
  },
  reorderChapters(bookId: string, chapterIds: string[]): Promise<CreatorBook> {
    return request<CreatorBook>(`${creatorBookPath(bookId)}/chapters/reorder`, {
      method: "PATCH",
      body: JSON.stringify({ chapterIds }),
    });
  },
};

interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
  allowedFormats: string;
}

export async function uploadCreatorCover(
  bookId: string,
  asset: {
    base64?: string | null;
    mimeType?: string | null;
    fileName?: string | null;
    fileSize?: number | null;
  },
) {
  if (!asset.base64) throw new Error("Could not read the selected cover image.");
  const extension = asset.fileName?.split(".").pop()?.toLowerCase();
  const mimeTypesByExtension: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    avif: "image/avif",
  };
  const mimeType = asset.mimeType ?? (extension ? mimeTypesByExtension[extension] : undefined);
  if (!mimeType || !Object.values(mimeTypesByExtension).includes(mimeType)) {
    throw new Error("Choose a JPG, PNG, WebP, or AVIF cover image.");
  }
  const sizeBytes = asset.fileSize ?? Math.ceil((asset.base64.length * 3) / 4);
  if (sizeBytes > 5 * 1024 * 1024) {
    throw new Error("Cover images must be 5 MB or smaller.");
  }
  const signature = await request<UploadSignature>("/media/signature", {
    method: "POST",
    body: JSON.stringify({ purpose: "COVER", publicIdPrefix: "cover" }),
  });
  const form = new FormData();
  form.append("file", `data:${mimeType};base64,${asset.base64}`);
  form.append("api_key", signature.apiKey);
  form.append("timestamp", String(signature.timestamp));
  form.append("signature", signature.signature);
  form.append("folder", signature.folder);
  form.append("public_id", signature.publicId);
  form.append("allowed_formats", signature.allowedFormats);
  form.append("transformation", "q_auto,f_auto");

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/image/upload`,
    { method: "POST", body: form },
  );
  if (!response.ok) {
    throw new Error(`Cover upload failed with status ${response.status}.`);
  }
  const uploaded = (await response.json()) as {
    public_id: string;
    secure_url: string;
    format: string;
  };
  return request<{ id: string; url: string }>("/media/confirm", {
    method: "POST",
    body: JSON.stringify({
      purpose: "COVER",
      publicId: uploaded.public_id,
      secureUrl: uploaded.secure_url,
      format: uploaded.format,
      mimeType,
      publicationId: bookId,
    }),
  });
}
