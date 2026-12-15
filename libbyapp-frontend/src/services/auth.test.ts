import { describe, expect, it } from "vitest";
import { getAuthErrorMessage } from "./auth";

describe("getAuthErrorMessage", () => {
  it("shows field validation errors returned by the API", () => {
    const error = Object.assign(new Error("Request failed with status code 400"), {
      isAxiosError: true,
      response: {
        data: {
          errors: ["username must match the required format", "password is too short"],
        },
      },
    });

    expect(getAuthErrorMessage(error)).toBe(
      "username must match the required format; password is too short",
    );
  });

  it("shows a backend message when the response has no validation errors", () => {
    const error = Object.assign(new Error("Request failed with status code 400"), {
      isAxiosError: true,
      response: { data: { message: "Passwords do not match" } },
    });

    expect(getAuthErrorMessage(error)).toBe("Passwords do not match");
  });

  it("falls back to the original error message when no API response is available", () => {
    expect(getAuthErrorMessage(new Error("Network unavailable"))).toBe(
      "Network unavailable",
    );
  });
});
