import { useQuery } from "@tanstack/react-query";
import { publications as demoPublications } from "../data";
import type { Publication } from "../types";
import { api, isApiConfigured } from "./api";

export function usePublications(filters: {
  search?: string;
  category?: string;
} = {}) {
  return useQuery({
    queryKey: ["publications", filters],
    queryFn: async (): Promise<Publication[]> => {
      if (isApiConfigured) {
        return api.listPublications({
          search: filters.search,
          category:
            filters.category && filters.category !== "All"
              ? filters.category.toLocaleLowerCase().replace(/\s+/g, "-")
              : undefined,
        });
      }

      const search = filters.search?.trim().toLocaleLowerCase() ?? "";
      return demoPublications.filter((publication) => {
        const matchesSearch =
          !search ||
          `${publication.title} ${publication.author} ${publication.category}`
            .toLocaleLowerCase()
            .includes(search);
        const matchesCategory =
          !filters.category ||
          filters.category === "All" ||
          publication.category === filters.category;
        return matchesSearch && matchesCategory;
      });
    },
    staleTime: isApiConfigured ? 60_000 : Infinity,
  });
}

export function usePublication(identifier: string) {
  return useQuery({
    queryKey: ["publication", identifier],
    queryFn: async () => {
      if (isApiConfigured) return api.getPublication(identifier);
      return demoPublications.find((item) => item.id === identifier) ?? null;
    },
    enabled: identifier.length > 0,
    staleTime: isApiConfigured ? 60_000 : Infinity,
  });
}
