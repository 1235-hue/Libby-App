import axios from "axios";
import { publications } from "../data";
import type { Publication } from "../types";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  timeout: 10_000,
});

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
}

export interface PublicationProvider {
  list(signal?: AbortSignal): Promise<Publication[]>;
}

const mockProvider: PublicationProvider = {
  async list() {
    return publications;
  },
};

const httpProvider: PublicationProvider = {
  async list(signal) {
    try {
      const response = await client.get<Publication[]>("/publications", { signal });
      return response.data;
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const apiError: ApiError = {
          message: typeof error.response?.data?.message === "string"
            ? error.response.data.message
            : error.message,
          status: error.response?.status,
          code: error.code,
        };
        throw apiError;
      }
      throw error;
    }
  },
};

export const publicationProvider: PublicationProvider =
  import.meta.env.PROD || import.meta.env.VITE_DATA_PROVIDER === "http"
    ? httpProvider
    : mockProvider;
