import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Publication, ReadingPlaylist } from "./types";

export type ReaderTheme = "dark" | "light" | "sepia";

export interface ServerReadingHistoryItem {
  publicationId: string;
  slug: string;
  title: string;
  currentChapterId: string | null;
  currentChapterTitle: string | null;
  percentComplete: number;
  lastReadAt: string;
}

interface LibbyState {
  savedIds: string[];
  followedAuthorIds: string[];
  followedPlaylistIds: string[];
  playlists: ReadingPlaylist[];
  currentPublicationId: string | null;
  currentPublication: Publication | null;
  serverReadingHistory: ServerReadingHistoryItem[];
  progress: Record<string, number>;
  readerTheme: ReaderTheme;
  fontSize: number;
  toggleSaved: (id: string) => void;
  toggleFollow: (id: string) => void;
  togglePlaylistFollow: (id: string) => void;
  toggleReaderTheme: () => void;
  createPlaylist: (name: string, description: string) => void;
  addToPlaylist: (playlistId: string, publicationId: string) => void;
  setProgress: (id: string, value: number) => void;
  setCurrentPublication: (publication: Publication) => void;
  setServerReadingHistory: (items: ServerReadingHistoryItem[]) => void;
  updateServerReadingProgress: (item: ServerReadingHistoryItem) => void;
  setFontSize: (value: number) => void;
}

export const useLibbyStore = create<LibbyState>()(
  persist(
    (set) => ({
      savedIds: ["quiet-signal", "cities-water"],
      followedAuthorIds: ["maya"],
      followedPlaylistIds: ["climate-hope"],
      playlists: [],
      currentPublicationId: "quiet-signal",
      currentPublication: null,
      serverReadingHistory: [],
      progress: { "quiet-signal": 42 },
      readerTheme: "dark",
      fontSize: 18,
      toggleSaved: (id) =>
        set((state) => ({
          savedIds: state.savedIds.includes(id)
            ? state.savedIds.filter((savedId) => savedId !== id)
            : [...state.savedIds, id],
        })),
      toggleFollow: (id) =>
        set((state) => ({
          followedAuthorIds: state.followedAuthorIds.includes(id)
            ? state.followedAuthorIds.filter((authorId) => authorId !== id)
            : [...state.followedAuthorIds, id],
        })),
      togglePlaylistFollow: (id) =>
        set((state) => ({
          followedPlaylistIds: state.followedPlaylistIds.includes(id)
            ? state.followedPlaylistIds.filter((playlistId) => playlistId !== id)
            : [...state.followedPlaylistIds, id],
        })),
      toggleReaderTheme: () =>
        set((state) => ({
          readerTheme:
            state.readerTheme === "dark"
              ? "sepia"
              : state.readerTheme === "sepia"
                ? "light"
                : "dark",
        })),
      createPlaylist: (name, description) =>
        set((state) => ({
          playlists: [
            ...state.playlists,
            {
              id: `my-${Date.now()}`,
              name,
              by: "Alex Morgan",
              ids: [],
              color: "lilac",
              description,
            },
          ],
        })),
      addToPlaylist: (playlistId, publicationId) =>
        set((state) => ({
          playlists: state.playlists.map((playlist) =>
            playlist.id === playlistId && !playlist.ids.includes(publicationId)
              ? { ...playlist, ids: [...playlist.ids, publicationId] }
              : playlist,
          ),
        })),
      setProgress: (id, value) =>
        set((state) => ({
          currentPublicationId: id,
          progress: {
            ...state.progress,
            [id]: Math.max(0, Math.min(100, Math.round(value))),
          },
        })),
      setCurrentPublication: (publication) =>
        set({
          currentPublicationId: publication.id,
          currentPublication: publication,
        }),
      setServerReadingHistory: (items) => {
        const progress = Object.fromEntries(
          items.map((item) => [item.slug, Math.round(item.percentComplete)]),
        );
        const current = items.find((item) => item.percentComplete < 100);
        set({
          serverReadingHistory: items,
          progress,
          currentPublicationId: current?.slug ?? null,
          currentPublication: null,
        });
      },
      updateServerReadingProgress: (item) =>
        set((state) => ({
          serverReadingHistory: [
            item,
            ...state.serverReadingHistory.filter(
              (existing) => existing.publicationId !== item.publicationId,
            ),
          ].sort((left, right) => right.lastReadAt.localeCompare(left.lastReadAt)),
          progress: {
            ...state.progress,
            [item.slug]: Math.round(item.percentComplete),
          },
          currentPublicationId: item.slug,
        })),
      setFontSize: (value) => set({ fontSize: Math.max(16, Math.min(26, value)) }),
    }),
    {
      name: "libbyapp-mobile-state",
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      partialize: (state) => ({
        savedIds: state.savedIds,
        followedAuthorIds: state.followedAuthorIds,
        followedPlaylistIds: state.followedPlaylistIds,
        playlists: state.playlists,
        currentPublicationId: state.currentPublicationId,
        currentPublication: state.currentPublication,
        serverReadingHistory: state.serverReadingHistory,
        progress: state.progress,
        readerTheme: state.readerTheme,
        fontSize: state.fontSize,
      }),
    },
  ),
);
