import { describe, expect, it } from "vitest";
import { publications } from "../data";
import { recommendPublications } from "./recommendations";

describe("recommendPublications", () => {
  it("ranks relevant categories and followed authors higher", () => {
    const result = recommendPublications(publications, {
      interests: ["Climate"],
      savedIds: [],
      followedAuthorIds: ["samuel"],
      readingIds: [],
      limit: 3,
    });

    expect(result[0].category).toBe("Climate");
    expect(result.map((item) => item.authorId)).toContain("samuel");
  });

  it("excludes saved and recently read items", () => {
    const result = recommendPublications(publications, {
      interests: ["Technology"],
      savedIds: ["quiet-signal"],
      followedAuthorIds: [],
      readingIds: ["attention-economy"],
    });

    expect(result.map((item) => item.id)).not.toContain("quiet-signal");
    expect(result.map((item) => item.id)).not.toContain("attention-economy");
  });

  it("limits repeated categories when alternatives are available", () => {
    const result = recommendPublications(publications, {
      interests: ["Technology"],
      savedIds: [],
      followedAuthorIds: ["maya", "david"],
      readingIds: [],
      limit: 4,
    });
    const firstFourCategories = result.slice(0, 4).map((item) => item.category);

    expect(firstFourCategories.filter((category) => category === "Technology")).toHaveLength(2);
    expect(result).toHaveLength(4);
  });
});
