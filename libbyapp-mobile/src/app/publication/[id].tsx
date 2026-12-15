import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { ActionButton, EmptyState, ErrorNotice, Page } from "../../components/UI";
import { authors, publications } from "../../data";
import { useLibbyStore } from "../../store";
import { colors, serifFont } from "../../theme";
import { usePublication } from "../../services/queries";
import { api, isApiConfigured, type ApiReaderChapter } from "../../services/api";

export default function PublicationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: fetchedPublication, error } = usePublication(id ?? "");
  const [chapters, setChapters] = useState<ApiReaderChapter[]>([]);
  const [chapterError, setChapterError] = useState<string | null>(null);
  const publication = fetchedPublication ?? publications.find((item) => item.id === id);
  const saved = useLibbyStore((state) => state.savedIds.includes(id ?? ""));
  const toggleSaved = useLibbyStore((state) => state.toggleSaved);
  const progress = useLibbyStore((state) => state.progress[id ?? ""]);

  useEffect(() => {
    if (!id || !isApiConfigured) return;
    let active = true;
    void api.getPublicationChapters(id)
      .then((response) => {
        if (active) setChapters(response.chapters);
      })
      .catch((cause: unknown) => {
        if (active) setChapterError(cause instanceof Error ? cause.message : "Unable to load chapters.");
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (!publication) {
    return (
      <Page>
        {error ? <ErrorNotice message={`Couldn't load this publication: ${error.message}`} /> : null}
        <EmptyState title="We couldn't find that read" detail="It may have moved. Discover another publication instead." />
      </Page>
    );
  }
  const author = authors.find((item) => item.id === publication.authorId);
  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}>
        <Pressable onPress={() => router.back()} style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingTop: 16 }}>
          <Ionicons name="arrow-back" size={17} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>Back</Text>
        </Pressable>
        {error ? <ErrorNotice message={`Showing the saved demo version: ${error.message}`} /> : null}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 17, marginTop: 20 }}>
          <Image source={{ uri: publication.cover }} style={{ width: 124, height: 164, borderRadius: 9, backgroundColor: colors.elevated }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.accent, fontSize: 9, fontWeight: "800", letterSpacing: 1 }}>{publication.kind.toUpperCase()} · {publication.category.toUpperCase()}</Text>
            <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 23, lineHeight: 28, marginTop: 7 }}>{publication.title}</Text>
            <Pressable onPress={() => router.push({ pathname: "/author/[id]", params: { id: publication.authorId } })}>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>{publication.author}</Text>
            </Pressable>
            <Text style={{ color: colors.subtle, fontSize: 10, marginTop: 10 }}>{publication.minutes} min · {publication.language} · {publication.price}</Text>
          </View>
        </View>
        <Text style={{ color: colors.text, fontSize: 14, lineHeight: 22, marginTop: 21 }}>{publication.description}</Text>
        <View style={{ flexDirection: "row", gap: 9, marginTop: 17 }}>
          <ActionButton label={progress ? "Continue reading" : "Read now"} icon="book-outline" onPress={() => router.push({ pathname: "/reader/[id]", params: { id: publication.id } })} />
          <ActionButton label={saved ? "Saved" : "Save"} icon={saved ? "bookmark" : "bookmark-outline"} secondary onPress={() => toggleSaved(publication.id)} />
        </View>
        {author ? (
          <Pressable onPress={() => router.push({ pathname: "/author/[id]", params: { id: author.id } })} style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 25, padding: 15, backgroundColor: colors.panel, borderRadius: 12 }}>
            <Image source={{ uri: author.avatar }} style={{ width: 45, height: 45, borderRadius: 23 }} />
            <View style={{ flex: 1 }}><Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1 }}>ABOUT THE AUTHOR</Text><Text style={{ color: colors.text, fontSize: 13, fontWeight: "700", marginTop: 4 }}>{author.name}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{author.bio}</Text></View>
            <Ionicons name="chevron-forward" size={17} color={colors.subtle} />
          </Pressable>
        ) : null}
        <View style={{ marginTop: 25 }}>
          <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 20 }}>Inside this publication</Text>
          {chapterError ? <ErrorNotice message={`Couldn't load chapters: ${chapterError}`} /> : null}
          {chapters.map((chapter, index) => (
            <Pressable key={chapter.id} onPress={() => chapter.accessible
              ? router.push({ pathname: "/reader/[id]", params: { id: publication.id, chapter: chapter.id } })
              : Alert.alert("Chapter locked", "A valid purchase or entitlement is required to read this chapter.")
            } style={{ minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line, opacity: chapter.accessible ? 1 : 0.6 }}>
              <Text style={{ color: colors.accent, fontSize: 11, fontWeight: "700" }}>{String(index + 1).padStart(2, "0")}</Text>
              <Text numberOfLines={1} style={{ flex: 1, color: colors.text, fontSize: 12, fontWeight: "600" }}>{chapter.title}</Text>
              {!chapter.accessible && <Ionicons name="lock-closed-outline" size={15} color={colors.muted} />}
            </Pressable>
          ))}
          {!chapterError && !chapters.length ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 10 }}>No published chapters are available yet.</Text> : null}
        </View>
      </ScrollView>
    </Page>
  );
}
