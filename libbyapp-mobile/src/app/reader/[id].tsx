import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type {
  ApiBookmark,
  ApiPublicationDetail,
  ApiReaderChapter,
  ApiReaderChapterContent,
} from "../../services/api";
import { api, getAccessToken, isApiConfigured, mapPublicationDetail } from "../../services/api";
import { useLibbyStore } from "../../store";
import { colors, serifFont } from "../../theme";

export default function ReaderScreen() {
  const { id, chapter: requestedChapterId } = useLocalSearchParams<{
    id: string;
    chapter?: string;
  }>();
  const [publication, setPublication] = useState<ApiPublicationDetail | null>(null);
  const [chapters, setChapters] = useState<ApiReaderChapter[]>([]);
  const [chapter, setChapter] = useState<ApiReaderChapterContent | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<ApiBookmark[]>([]);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [chapterLayout, setChapterLayout] = useState<{
    chapterId: string;
    y: number;
    height: number;
  } | null>(null);
  const [percent, setPercent] = useState(0);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const restoredChapterId = useRef<string | null>(null);
  const setProgress = useLibbyStore((state) => state.setProgress);
  const setCurrentPublication = useLibbyStore((state) => state.setCurrentPublication);
  const updateServerReadingProgress = useLibbyStore((state) => state.updateServerReadingProgress);
  const readerTheme = useLibbyStore((state) => state.readerTheme);
  const fontSize = useLibbyStore((state) => state.fontSize);
  const setFontSize = useLibbyStore((state) => state.setFontSize);
  const toggleReaderTheme = useLibbyStore((state) => state.toggleReaderTheme);

  useEffect(() => {
    if (!id || !isApiConfigured) return;
    let active = true;
    void (async () => {
      try {
        const [record, chapterList, token] = await Promise.all([
          api.getPublicationRecord(id),
          api.getPublicationChapters(id),
          getAccessToken(),
        ]);
        if (!active) return;
        const accessible = chapterList.chapters.filter((item) => item.accessible);
        let resumeChapterId = accessible.some((item) => item.id === requestedChapterId)
          ? requestedChapterId ?? null
          : null;
        let savedPercent = useLibbyStore.getState().progress[record.slug] ?? 0;
        let hasSavedProgress = false;
        let loadedBookmarks: ApiBookmark[] = [];
        let historyLoadFailed = false;
        let bookmarksLoadFailed = false;
        if (token) {
          try {
            const history = await api.getReadingProgress({ page: 1, limit: 100 });
            const previous = history.data.find((item) => item.publicationId === record.id);
            if (previous) {
              if (!resumeChapterId && previous.currentChapterId && accessible.some((item) => item.id === previous.currentChapterId)) {
                resumeChapterId = previous.currentChapterId;
              }
              savedPercent = Number(previous.percentComplete);
              hasSavedProgress = true;
            }
          } catch {
            historyLoadFailed = true;
          }
          try {
            loadedBookmarks = await api.getBookmarks();
          } catch {
            bookmarksLoadFailed = true;
          }
        }
        if (!active) return;
        setError(null);
        setPublication(record);
        setCurrentPublication(mapPublicationDetail(record));
        setChapters(chapterList.chapters);
        setHasInteracted(false);
        setAuthenticated(Boolean(token));
        restoredChapterId.current = null;
        setPercent(savedPercent);
        if (hasSavedProgress) setProgress(record.slug, savedPercent);
        setBookmarks(loadedBookmarks);
        if (historyLoadFailed) Alert.alert("Reading position unavailable", "Your saved reading position could not be loaded.");
        if (bookmarksLoadFailed) Alert.alert("Bookmarks unavailable", "Your chapter bookmarks could not be loaded.");
        const firstChapter = accessible.find((item) => item.id === resumeChapterId)
          ?? accessible[0];
        setSelectedChapterId(firstChapter?.id ?? null);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load this publication.");
        }
      } finally {
        if (active) setLoadedId(id);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, requestedChapterId, setCurrentPublication, setProgress]);

  const loading = loadedId !== id;
  useEffect(() => {
    if (!publication || !selectedChapterId) return;
    let active = true;
    void api.getChapterContent(publication.slug, selectedChapterId)
      .then((loadedChapter) => {
        if (active) {
          setChapter(loadedChapter);
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load this chapter.");
      });
    return () => {
      active = false;
    };
  }, [publication, selectedChapterId]);

  const selectedChapter = chapter?.id === selectedChapterId ? chapter : null;
  const selectedIndex = chapters.findIndex((item) => item.id === selectedChapterId);
  const currentBookmark = bookmarks.find((item) => item.chapterId === selectedChapterId);

  useEffect(() => {
    if (!authenticated || !selectedChapter || !chapterLayout
      || chapterLayout.chapterId !== selectedChapter.id || hasInteracted
      || restoredChapterId.current === selectedChapter.id || percent <= 0) return;
    const fraction = Math.max(
      0,
      Math.min(1, (percent / 100) * chapters.length - selectedIndex),
    );
    const target = Math.max(
      0,
      chapterLayout.y + chapterLayout.height * fraction,
    );
    restoredChapterId.current = selectedChapter.id;
    scrollRef.current?.scrollTo({ y: target, animated: false });
  }, [authenticated, chapterLayout, chapters.length, hasInteracted, percent, selectedChapter, selectedIndex]);

  useEffect(() => {
    if (!authenticated || !publication || !selectedChapter || !hasInteracted) return;
    let active = true;
    const timer = setTimeout(() => {
      void api.updateReadingProgress(publication.id, {
        currentChapterId: selectedChapter.id,
        percentComplete: Math.round(percent * 100) / 100,
      }).then((saved) => {
        if (!saved.publication || !active) return;
        updateServerReadingProgress({
          publicationId: saved.publicationId,
          slug: saved.publication.slug,
          title: saved.publication.title,
          currentChapterId: saved.currentChapterId,
          currentChapterTitle: saved.currentChapter?.title ?? null,
          percentComplete: Number(saved.percentComplete),
          lastReadAt: saved.lastReadAt,
        });
      }).catch((saveError: unknown) => {
        if (active) setError(saveError instanceof Error ? saveError.message : "Couldn't save reading progress.");
      });
    }, 800);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [authenticated, hasInteracted, percent, publication, selectedChapter, updateServerReadingProgress]);

  const palette =
    readerTheme === "light"
      ? { background: "#f3f0e9", text: "#24251f", muted: "#77766e", accent: "#58762e", panel: "#e7e2d7" }
      : readerTheme === "sepia"
        ? { background: "#29241d", text: "#e8dbc1", muted: "#b2a78d", accent: "#c4ee76", panel: "#373025" }
        : { background: colors.background, text: colors.text, muted: colors.muted, accent: colors.accent, panel: colors.panel };

  function selectChapter(nextChapter: ApiReaderChapter) {
    if (!nextChapter.accessible) {
      Alert.alert("Chapter locked", "A valid purchase or entitlement is required to read this chapter.");
      return;
    }
    const nextIndex = chapters.findIndex((item) => item.id === nextChapter.id);
    setChapter(null);
    setChapterLayout(null);
    setError(null);
    setSelectedChapterId(nextChapter.id);
    setPercent(Math.round((nextIndex / Math.max(chapters.length, 1)) * 100));
    if (publication) setProgress(publication.slug, (nextIndex / Math.max(chapters.length, 1)) * 100);
    setHasInteracted(true);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  function updateScrollProgress(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (!publication || !selectedChapter || selectedIndex < 0) return;
    const { contentOffset } = event.nativeEvent;
    const chapterRatio = chapterLayout?.chapterId === selectedChapter.id
      ? Math.max(0, Math.min(
        1,
        (contentOffset.y - chapterLayout.y) / Math.max(chapterLayout.height, 1),
      ))
      : 0;
    const updated = Math.round(((selectedIndex + chapterRatio) / Math.max(chapters.length, 1)) * 100);
    setPercent(updated);
    setProgress(publication.slug, updated);
    setHasInteracted(true);
  }

  async function toggleChapterBookmark() {
    if (!publication || !selectedChapter || !await getAccessToken()) {
      Alert.alert("Sign in to bookmark", "Chapter bookmarks are saved to your account.");
      return;
    }
    try {
      if (currentBookmark) {
        await api.removeBookmark(currentBookmark.id);
        setBookmarks((items) => items.filter((item) => item.id !== currentBookmark.id));
      } else {
        const created = await api.createBookmark({
          publicationId: publication.id,
          chapterId: selectedChapter.id,
          label: selectedChapter.title,
          locator: selectedChapter.id,
        });
        setBookmarks((items) => [created, ...items]);
      }
    } catch (bookmarkError) {
      Alert.alert("Bookmark unavailable", bookmarkError instanceof Error ? bookmarkError.message : "Couldn't update this bookmark.");
    }
  }

  if (!id || !isApiConfigured) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: 24, justifyContent: "center" }}>
        <Text style={{ color: colors.text, fontSize: 22, fontFamily: serifFont }}>Reader unavailable</Text>
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 8 }}>Connect to the LibbyApp API to load published chapters.</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 20 }}><Text style={{ color: colors.accent }}>Go back</Text></Pressable>
      </SafeAreaView>
    );
  }
  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: colors.muted }}>Loading published chapters…</Text>
      </SafeAreaView>
    );
  }
  if (!publication) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: 24, justifyContent: "center" }}>
        <Text style={{ color: colors.text, fontSize: 22, fontFamily: serifFont }}>This read is unavailable</Text>
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 8 }}>{error ?? "Return to your library and choose another publication."}</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 20 }}><Text style={{ color: colors.accent }}>Go back</Text></Pressable>
      </SafeAreaView>
    );
  }

  const nextChapter = chapters[selectedIndex + 1];
  const paragraphs = selectedChapter?.body?.split(/\r?\n\s*\r?\n/).filter(Boolean) ?? [];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top", "bottom"]}>
      <View style={{ minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: colors.line }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close reader">
          <Ionicons name="chevron-down" size={23} color={palette.muted} />
        </Pressable>
        <Text style={{ color: palette.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1 }}>READING</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <Pressable onPress={() => setFontSize(fontSize - 1)} accessibilityRole="button" accessibilityLabel="Decrease text size">
            <Text style={{ color: palette.text, fontSize: 14 }}>A−</Text>
          </Pressable>
          <Pressable onPress={() => setFontSize(fontSize + 1)} accessibilityRole="button" accessibilityLabel="Increase text size">
            <Text style={{ color: palette.text, fontSize: 17 }}>A+</Text>
          </Pressable>
          <Pressable onPress={toggleReaderTheme} accessibilityRole="button" accessibilityLabel="Change reader theme">
            <Ionicons name="contrast-outline" size={20} color={palette.muted} />
          </Pressable>
          <Pressable onPress={() => void toggleChapterBookmark()} accessibilityRole="button" accessibilityLabel={currentBookmark ? "Remove bookmark" : "Bookmark chapter"}>
            <Ionicons name={currentBookmark ? "bookmark" : "bookmark-outline"} size={19} color={currentBookmark ? palette.accent : palette.muted} />
          </Pressable>
        </View>
      </View>
      <ScrollView
        ref={scrollRef}
        onScroll={updateScrollProgress}
        scrollEventThrottle={500}
        contentContainerStyle={{ maxWidth: 700, width: "100%", alignSelf: "center", paddingHorizontal: 25, paddingTop: 30, paddingBottom: 42 }}
      >
        <Text style={{ color: palette.accent, fontSize: 9, fontWeight: "800", letterSpacing: 1.4 }}>{publication.type} · {publication.language.name}</Text>
        <Text style={{ color: palette.text, fontSize: 30, lineHeight: 37, fontFamily: serifFont, marginTop: 10 }}>{publication.title}</Text>
        <Text style={{ color: palette.muted, fontSize: 12, marginTop: 8 }}>{publication.authors.map((item) => item.author.name).join(", ") || "Independent creator"}</Text>
        <Text style={{ color: palette.muted, fontSize: 11, marginTop: 18 }}>You’re {percent}% through this read.</Text>
        <View style={{ width: "100%", height: 3, backgroundColor: palette.panel, borderRadius: 2, marginTop: 8 }}>
          <View style={{ width: `${percent}%`, height: 3, backgroundColor: palette.accent, borderRadius: 2 }} />
        </View>
        <View style={{ marginTop: 25, gap: 8 }}>
          {chapters.map((item, index) => (
            <Pressable key={item.id} onPress={() => selectChapter(item)} style={{ minHeight: 42, paddingHorizontal: 11, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: item.id === selectedChapterId ? palette.panel : "transparent", borderRadius: 7, opacity: item.accessible ? 1 : 0.55 }}>
              <Text style={{ color: palette.accent, fontSize: 10, fontWeight: "700" }}>{String(index + 1).padStart(2, "0")}</Text>
              <Text numberOfLines={1} style={{ flex: 1, color: palette.text, fontSize: 12, fontWeight: "600" }}>{item.title}</Text>
              {!item.accessible && <Ionicons name="lock-closed-outline" size={15} color={palette.muted} />}
            </Pressable>
          ))}
        </View>
        {selectedChapter ? (
          <View onLayout={(event) => setChapterLayout({
            chapterId: selectedChapter.id,
            y: event.nativeEvent.layout.y,
            height: event.nativeEvent.layout.height,
          })}>
            <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 22 }} />
            <Text style={{ color: palette.text, fontSize: 25, lineHeight: 32, fontFamily: serifFont, marginBottom: 16 }}>{selectedChapter.title}</Text>
            {paragraphs.length
              ? paragraphs.map((paragraph, index) => <Text key={`${selectedChapter.id}-${index}`} style={{ color: palette.text, fontSize, lineHeight: fontSize * 1.75, marginBottom: 20 }}>{paragraph}</Text>)
              : <Text style={{ color: palette.muted, fontSize: 13, lineHeight: 20 }}>This chapter does not contain any text yet.</Text>}
          </View>
        ) : selectedChapterId ? <Text style={{ color: palette.muted, marginTop: 20 }}>{error ?? "Loading chapter content…"}</Text> : <Text style={{ color: palette.muted, marginTop: 20 }}>No chapters are currently available to your account.</Text>}
        {error ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontSize: 11, marginTop: 14 }}>{error}</Text> : null}
        {selectedChapterId ? (
          <View style={{ flexDirection: "row", gap: 10, marginTop: 20 }}>
            <Pressable disabled={selectedIndex <= 0} onPress={() => selectChapter(chapters[selectedIndex - 1])} style={{ flex: 1, minHeight: 45, alignItems: "center", justifyContent: "center", backgroundColor: palette.panel, borderRadius: 8, opacity: selectedIndex <= 0 ? 0.45 : 1 }}>
              <Text style={{ color: palette.text, fontSize: 12, fontWeight: "600" }}>Previous chapter</Text>
            </Pressable>
            <Pressable onPress={() => {
              if (nextChapter?.accessible) selectChapter(nextChapter);
              else if (!nextChapter && selectedIndex === chapters.length - 1) {
                setPercent(100);
                setProgress(publication.slug, 100);
                setHasInteracted(true);
              } else if (nextChapter) {
                Alert.alert("Chapter locked", "A valid purchase or entitlement is required to continue.");
              }
            }} style={{ flex: 1, minHeight: 45, alignItems: "center", justifyContent: "center", backgroundColor: palette.accent, borderRadius: 8 }}>
              <Text style={{ color: readerTheme === "light" ? "#fff" : colors.background, fontSize: 12, fontWeight: "700" }}>{nextChapter ? "Next chapter" : "Finish reading"}</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
