import { describe, expect, it } from "vitest";
import { validateMediaFile } from "./media";

describe("validateMediaFile", () => {
  it("accepts supported cover images", () => {
    const file = new File(["cover"], "cover.webp", { type: "image/webp" });
    expect(validateMediaFile(file, "cover")).toBeNull();
  });

  it("rejects unsupported cover images", () => {
    const file = new File(["not an image"], "cover.gif", { type: "image/gif" });
    expect(validateMediaFile(file, "cover")).toContain("Choose a JPG");
  });

  it("accepts EPUB documents by extension", () => {
    const file = new File(["book"], "book.epub", { type: "application/octet-stream" });
    expect(validateMediaFile(file, "document")).toBeNull();
  });

  it("rejects documents above the size limit", () => {
    const file = new File(["paper"], "paper.pdf", { type: "application/pdf" });
    Object.defineProperty(file, "size", { value: 100 * 1024 * 1024 + 1 });
    expect(validateMediaFile(file, "document")).toContain("100 MB");
  });
});
