import axios from "axios";
import { getAccessToken, refreshSession } from "./auth";
import type { Publication } from "../types";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  timeout: 10_000,
  withCredentials: true,
});

export interface ReaderPublicationRecord {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  type: string;
  language: { code: string; name: string };
  estimatedMinutes: number | null;
  priceMinor: number | null;
  authors: Array<{ author: { id: string; name: string } }>;
  media: Array<{ url: string }>;
  categories: Array<{ category: { name: string } }>;
}

export interface ReaderChapterSummary {
  id: string;
  title: string;
  position: number;
  wordCount: number | null;
  isFree: boolean;
  accessible: boolean;
}

export interface ReaderChapterContent extends ReaderChapterSummary {
  body: string | null;
}

export interface ReaderChapterList {
  access: "FREE" | "FREEMIUM" | "PREMIUM";
  chapters: ReaderChapterSummary[];
}

export interface ReadingProgressRecord {
  id: string;
  publicationId: string;
  currentChapterId: string | null;
  percentComplete: number | string;
  lastReadAt: string;
  publication: { id: string; slug: string; title: string };
  currentChapter: { id: string; title: string; position: number } | null;
}

export interface BookmarkRecord {
  id: string;
  publicationId: string;
  chapterId: string | null;
  label: string | null;
  locator: string | null;
  publication: { id: string; slug: string; title: string };
  chapter: { id: string; title: string; position: number } | null;
}

interface Paginated<T> {
  data: T[];
}

async function request<T>(
  method: "get" | "put" | "post" | "delete",
  path: string,
  data?: unknown,
): Promise<T> {
  const token = getAccessToken();
  const send = (accessToken: string | null) =>
    client.request<T>({
      method,
      url: path,
      data,
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
    });

  try {
    return (await send(token)).data;
  } catch (error) {
    if (!token || !axios.isAxiosError(error) || error.response?.status !== 401) {
      throw error;
    }
    const refreshed = await refreshSession();
    if (!refreshed) throw error;
    return (await send(refreshed.accessToken)).data;
  }
}

export function getReaderPublication(identifier: string) {
  return request<ReaderPublicationRecord>(
    "get",
    `/publications/${encodeURIComponent(identifier)}`,
  );
}

export function listReaderChapters(identifier: string) {
  return request<ReaderChapterList>(
    "get",
    `/publications/${encodeURIComponent(identifier)}/chapters`,
  );
}

export function getReaderChapter(identifier: string, chapterId: string) {
  return request<ReaderChapterContent>(
    "get",
    `/publications/${encodeURIComponent(identifier)}/chapters/${encodeURIComponent(chapterId)}`,
  );
}

export function getReadingHistory() {
  return request<Paginated<ReadingProgressRecord>>("get", "/reading-progress?page=1&limit=100");
}

export function saveReadingProgress(
  publicationId: string,
  input: { currentChapterId: string; percentComplete: number },
) {
  return request<ReadingProgressRecord>(
    "put",
    `/reading-progress/${encodeURIComponent(publicationId)}`,
    input,
  );
}

export function getBookmarks() {
  return request<BookmarkRecord[]>("get", "/bookmarks");
}

export function createChapterBookmark(input: {
  publicationId: string;
  chapterId: string;
  label: string;
  locator: string;
}) {
  return request<BookmarkRecord>("post", "/bookmarks", input);
}

export function removeBookmark(bookmarkId: string) {
  return request<{ success: true }>(
    "delete",
    `/bookmarks/${encodeURIComponent(bookmarkId)}`,
  );
}

export function toReaderPublication(record: ReaderPublicationRecord): Publication {
  const type = record.type.toUpperCase();
  return {
    id: record.slug,
    title: record.title,
    author: record.authors[0]?.author.name ?? "Independent creator",
    authorId: record.authors[0]?.author.id ?? "",
    kind: type === "ARTICLE" ? "Article" : type === "RESEARCH" ? "Research" : "Book",
    category: record.categories[0]?.category.name ?? "Uncategorized",
    language: record.language.name,
    minutes: record.estimatedMinutes ?? 0,
    price: record.priceMinor && record.priceMinor > 0 ? "Premium" : "Free",
    description: record.description ?? "",
    cover: record.media[0]?.url ?? "",
  };
}
