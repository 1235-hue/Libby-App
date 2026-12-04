export type MediaKind = "cover" | "document";

const limits: Record<MediaKind, number> = {
  cover: 5 * 1024 * 1024,
  document: 100 * 1024 * 1024,
};

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const documentTypes = new Set(["application/pdf", "application/epub+zip"]);

export function validateMediaFile(file: File, kind: MediaKind): string | null {
  const isEpub = kind === "document" && file.name.toLowerCase().endsWith(".epub");
  const accepted = kind === "cover"
    ? imageTypes.has(file.type)
    : documentTypes.has(file.type) || isEpub;

  if (!accepted) {
    return kind === "cover"
      ? "Choose a JPG, PNG, WebP, or AVIF cover image."
      : "Choose a PDF or EPUB publication.";
  }
  if (file.size > limits[kind]) {
    const limit = kind === "cover" ? "5 MB" : "100 MB";
    return `File is too large. The maximum ${kind} size is ${limit}.`;
  }
  return null;
}

export function createLocalMediaPreview(file: File): string {
  return URL.createObjectURL(file);
}
