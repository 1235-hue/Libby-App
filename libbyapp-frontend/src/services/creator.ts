import axios from "axios";
import { getAccessToken } from "./auth";
import { validateMediaFile } from "./media";

export type BookStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "PUBLISHED"
  | "HIDDEN"
  | "ARCHIVED"
  | "REMOVED";
export type ChapterStatus = "DRAFT" | "PUBLISHED" | "HIDDEN";
export type BookAccess = "FREE" | "FREEMIUM" | "PREMIUM";

export interface CreatorChapter {
  id: string;
  title: string;
  body: string | null;
  position: number;
  isFree: boolean;
  status: ChapterStatus;
  wordCount: number | null;
  publishedAt: string | null;
}

export interface CreatorBook {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  status: BookStatus;
  languageCode: string;
  isbn: string | null;
  pageCount: number | null;
  access: BookAccess;
  priceMinor: number | null;
  currency: string | null;
  publishedAt: string | null;
  chapters: CreatorChapter[];
  media: Array<{ id: string; url: string }>;
  authors: Array<{ author: { id: string; name: string; slug: string } }>;
}

export interface BookInput {
  title: string;
  subtitle?: string | null;
  description?: string | null;
  languageCode?: string;
  isbn?: string | null;
  pageCount?: number | null;
  access?: BookAccess;
  priceMinor?: number | null;
  currency?: string | null;
}

export interface ChapterInput {
  title: string;
  body?: string | null;
  isFree?: boolean;
}

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  timeout: 20_000,
});

client.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function bookPath(bookId?: string) {
  return bookId
    ? `/creator/books/${encodeURIComponent(bookId)}`
    : "/creator/books";
}

export async function listCreatorBooks() {
  const response = await client.get<CreatorBook[]>(bookPath());
  return response.data;
}

export async function getCreatorBook(bookId: string) {
  const response = await client.get<CreatorBook>(bookPath(bookId));
  return response.data;
}

export async function createCreatorBook(input: BookInput) {
  const response = await client.post<CreatorBook>(bookPath(), input);
  return response.data;
}

export async function updateCreatorBook(bookId: string, input: Partial<BookInput>) {
  const response = await client.patch<CreatorBook>(bookPath(bookId), input);
  return response.data;
}

export async function deleteCreatorBook(bookId: string) {
  await client.delete(bookPath(bookId));
}

export async function setBookStatus(
  bookId: string,
  status: "publish" | "hide" | "draft",
) {
  const response = await client.post<CreatorBook>(
    `${bookPath(bookId)}/${status}`,
  );
  return response.data;
}

export async function createCreatorChapter(bookId: string, input: ChapterInput) {
  const response = await client.post<CreatorChapter>(
    `${bookPath(bookId)}/chapters`,
    input,
  );
  return response.data;
}

export async function updateCreatorChapter(
  bookId: string,
  chapterId: string,
  input: Partial<ChapterInput>,
) {
  const response = await client.patch<CreatorChapter>(
    `${bookPath(bookId)}/chapters/${encodeURIComponent(chapterId)}`,
    input,
  );
  return response.data;
}

export async function deleteCreatorChapter(bookId: string, chapterId: string) {
  await client.delete(
    `${bookPath(bookId)}/chapters/${encodeURIComponent(chapterId)}`,
  );
}

export async function setChapterStatus(
  bookId: string,
  chapterId: string,
  status: "publish" | "hide" | "draft",
) {
  const response = await client.post<CreatorChapter>(
    `${bookPath(bookId)}/chapters/${encodeURIComponent(chapterId)}/${status}`,
  );
  return response.data;
}

export async function reorderCreatorChapters(bookId: string, chapterIds: string[]) {
  const response = await client.patch<CreatorBook>(
    `${bookPath(bookId)}/chapters/reorder`,
    { chapterIds },
  );
  return response.data;
}

interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
  allowedFormats: string;
}

interface CloudinaryUpload {
  public_id: string;
  secure_url: string;
  format: string;
}

export async function uploadBookCover(file: File, bookId: string) {
  const error = validateMediaFile(file, "cover");
  if (error) throw new Error(error);

  const { data: signature } = await client.post<UploadSignature>(
    "/media/signature",
    { purpose: "COVER", publicIdPrefix: "cover" },
  );
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signature.apiKey);
  form.append("timestamp", String(signature.timestamp));
  form.append("signature", signature.signature);
  form.append("folder", signature.folder);
  form.append("public_id", signature.publicId);
  form.append("allowed_formats", signature.allowedFormats);
  form.append("transformation", "q_auto,f_auto");

  const { data: uploaded } = await axios.post<CloudinaryUpload>(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/image/upload`,
    form,
    { timeout: 60_000 },
  );
  const { data: media } = await client.post<{ id: string; url: string }>(
    "/media/confirm",
    {
      purpose: "COVER",
      publicId: uploaded.public_id,
      secureUrl: uploaded.secure_url,
      format: uploaded.format,
      mimeType: file.type,
      publicationId: bookId,
    },
  );
  return media;
}
