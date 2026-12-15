import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Publication, ReadingClub, ReadingComment, ReadingPlaylist } from "./types";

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
  followedOrganizationNames: string[];
  playlists: ReadingPlaylist[];
  clubs: ReadingClub[];
  joinedClubIds: string[];
  comments: Record<string, ReadingComment[]>;
  reactedPublicationIds: string[];
  profilePublic: boolean;
  readingActivityPublic: boolean;
  currentPublicationId: string | null;
  currentPublication: Publication | null;
  serverReadingHistory: ServerReadingHistoryItem[];
  progress: Record<string, number>;
  bookmarks: Record<string, number[]>;
  readerTheme: "dark" | "light" | "sepia";
  fontSize: number;
  interests: string[];
  draftTitle: string;
  draftBody: string;
  publicationStatus: "draft" | "published";
  toggleSaved: (id: string) => void;
  toggleFollow: (id: string) => void;
  togglePlaylistFollow: (id: string) => void;
  toggleOrganizationFollow: (name: string) => void;
  createClub: (name: string, topic: string, isPrivate?: boolean) => void;
  toggleClubMembership: (id: string) => void;
  addComment: (publicationId: string, message: string) => void;
  togglePublicationReaction: (publicationId: string) => void;
  setProfilePrivacy: (setting: "profilePublic" | "readingActivityPublic", value: boolean) => void;
  createPlaylist: (name: string, description: string, isPrivate?: boolean) => void;
  addToPlaylist: (playlistId: string, publicationId: string) => void;
  removeFromPlaylist: (playlistId: string, publicationId: string) => void;
  movePlaylistItem: (playlistId: string, publicationId: string, offset: -1 | 1) => void;
  startReading: (id: string) => void;
  setCurrentPublication: (publication: Publication) => void;
  setServerReadingHistory: (items: ServerReadingHistoryItem[]) => void;
  updateServerReadingProgress: (item: ServerReadingHistoryItem) => void;
  setProgress: (id: string, value: number) => void;
  toggleBookmark: (id: string, location: number) => void;
  setReaderTheme: (theme: LibbyState["readerTheme"]) => void;
  setFontSize: (size: number) => void;
  setInterests: (interests: string[]) => void;
  saveDraft: (title: string, body: string) => void;
  publishDraft: (title: string, body: string) => void;
}

export const useLibbyStore = create<LibbyState>()(
  persist(
    (set) => ({
      savedIds: ["quiet-signal", "cities-water"],
      followedAuthorIds: ["maya"],
      followedPlaylistIds: ["climate-hope"],
      followedOrganizationNames: [],
      playlists: [
        { id: "my-reading-list", name: "Weekend reading", description: "A little time for good ideas.", items: ["quiet-signal"], private: false },
      ],
      clubs: [
        { id: "open-book-club", name: "The Open Book Club", topic: "Stories that change how we see", tone: "forest", memberCount: 1200, private: false },
        { id: "future-together", name: "Future, Together", topic: "Climate ideas and practical hope", tone: "amber", memberCount: 846, private: false },
        { id: "sunday-essay", name: "The Sunday Essay", topic: "One good essay, every week", tone: "lilac", memberCount: 2400, private: false },
      ],
      joinedClubIds: [],
      comments: {
        "quiet-signal": [
          { id: "comment-maya", author: "Nia Williams", message: "The reminder to make space for quiet feels especially useful this week.", createdAt: "Yesterday" },
        ],
      },
      reactedPublicationIds: [],
      profilePublic: true,
      readingActivityPublic: false,
      currentPublicationId: "quiet-signal",
      currentPublication: null,
      serverReadingHistory: [],
      progress: { "quiet-signal": 42 },
      bookmarks: {},
      readerTheme: "dark",
      fontSize: 18,
      interests: ["Technology", "Climate", "Culture"],
      draftTitle: "",
      draftBody: "",
      publicationStatus: "draft",
      toggleSaved: (id) => set((state) => ({
        savedIds: state.savedIds.includes(id) ? state.savedIds.filter((savedId) => savedId !== id) : [...state.savedIds, id],
      })),
      toggleFollow: (id) => set((state) => ({
        followedAuthorIds: state.followedAuthorIds.includes(id)
          ? state.followedAuthorIds.filter((authorId) => authorId !== id)
          : [...state.followedAuthorIds, id],
      })),
      togglePlaylistFollow: (id) => set((state) => ({
        followedPlaylistIds: state.followedPlaylistIds.includes(id)
          ? state.followedPlaylistIds.filter((playlistId) => playlistId !== id)
          : [...state.followedPlaylistIds, id],
      })),
      toggleOrganizationFollow: (name) => set((state) => ({
        followedOrganizationNames: state.followedOrganizationNames.includes(name)
          ? state.followedOrganizationNames.filter((item) => item !== name)
          : [...state.followedOrganizationNames, name],
      })),
      createClub: (name, topic, isPrivate = false) => set((state) => ({
        clubs: [...state.clubs, {
          id: `club-${Date.now()}`,
          name,
          topic,
          tone: "lilac",
          memberCount: 1,
          private: isPrivate,
        }],
      })),
      toggleClubMembership: (id) => set((state) => {
        const isJoined = state.joinedClubIds.includes(id);
        return {
          joinedClubIds: isJoined
            ? state.joinedClubIds.filter((clubId) => clubId !== id)
            : [...state.joinedClubIds, id],
          clubs: state.clubs.map((club) => club.id === id
            ? { ...club, memberCount: Math.max(0, club.memberCount + (isJoined ? -1 : 1)) }
            : club),
        };
      }),
      addComment: (publicationId, message) => set((state) => ({
        comments: {
          ...state.comments,
          [publicationId]: [
            ...(state.comments[publicationId] ?? []),
            { id: `comment-${Date.now()}`, author: "Alex Morgan", message, createdAt: "Just now" },
          ],
        },
      })),
      togglePublicationReaction: (publicationId) => set((state) => ({
        reactedPublicationIds: state.reactedPublicationIds.includes(publicationId)
          ? state.reactedPublicationIds.filter((id) => id !== publicationId)
          : [...state.reactedPublicationIds, publicationId],
      })),
      setProfilePrivacy: (setting, value) => set({ [setting]: value }),
      createPlaylist: (name, description, isPrivate = false) => set((state) => ({
        playlists: [...state.playlists, { id: `playlist-${Date.now()}`, name, description, items: [], private: isPrivate }],
      })),
      addToPlaylist: (playlistId, publicationId) => set((state) => ({
        playlists: state.playlists.map((playlist) => playlist.id === playlistId && !playlist.items.includes(publicationId)
          ? { ...playlist, items: [...playlist.items, publicationId] }
          : playlist),
      })),
      removeFromPlaylist: (playlistId, publicationId) => set((state) => ({
        playlists: state.playlists.map((playlist) => playlist.id === playlistId
          ? { ...playlist, items: playlist.items.filter((item) => item !== publicationId) }
          : playlist),
      })),
      movePlaylistItem: (playlistId, publicationId, offset) => set((state) => ({
        playlists: state.playlists.map((playlist) => {
          if (playlist.id !== playlistId) return playlist;
          const index = playlist.items.indexOf(publicationId);
          const destination = index + offset;
          if (index < 0 || destination < 0 || destination >= playlist.items.length) return playlist;
          const items = [...playlist.items];
          [items[index], items[destination]] = [items[destination], items[index]];
          return { ...playlist, items };
        }),
      })),
      startReading: (id) => set({ currentPublicationId: id }),
      setCurrentPublication: (publication) => set({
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
      updateServerReadingProgress: (item) => set((state) => ({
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
      setProgress: (id, value) => set((state) => ({
        progress: { ...state.progress, [id]: Math.max(0, Math.min(100, value)) },
        currentPublicationId: id,
      })),
      toggleBookmark: (id, location) => set((state) => {
        const locations = state.bookmarks[id] ?? [];
        return {
          bookmarks: {
            ...state.bookmarks,
            [id]: locations.includes(location) ? locations.filter((item) => item !== location) : [...locations, location],
          },
        };
      }),
      setReaderTheme: (readerTheme) => set({ readerTheme }),
      setFontSize: (fontSize) => set({ fontSize }),
      setInterests: (interests) => set({ interests }),
      saveDraft: (draftTitle, draftBody) => set({ draftTitle, draftBody, publicationStatus: "draft" }),
      publishDraft: (draftTitle, draftBody) => set({ draftTitle, draftBody, publicationStatus: "published" }),
    }),
    { name: "libbyapp-demo" },
  ),
);
