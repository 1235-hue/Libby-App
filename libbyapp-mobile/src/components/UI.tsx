import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Image, ImageBackground, Pressable, StyleSheet, Text, View } from "react-native";
import { Link, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { authors, publications, readingPlaylists } from "../data";
import { useLibbyStore } from "../store";
import { colors, serifFont } from "../theme";
import type { Author, Publication, ReadingPlaylist } from "../types";
import { api, getAccessToken, isApiConfigured } from "../services/api";

export function Page({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.topbar}>
        <Link href="/(tabs)" asChild>
          <Pressable style={styles.brand} accessibilityRole="button" accessibilityLabel="Go to home">
            <View style={styles.brandMark}>
              <Ionicons name="book-outline" size={19} color={colors.background} />
            </View>
            <Text style={styles.brandText}>libby<Text style={{ color: colors.accent }}>app</Text></Text>
          </Pressable>
        </Link>
        <Link href="/profile" asChild>
          <Pressable style={styles.profileButton} accessibilityRole="button" accessibilityLabel="Open your profile">
            <Text style={styles.profileInitial}>A</Text>
          </Pressable>
        </Link>
      </View>
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}

export function Heading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.heading}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.headingTitle}>{title}</Text>
      {subtitle ? <Text style={styles.headingSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionTitle({
  title,
  subtitle,
  action,
  onPress,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.sectionTitleRow}>
      <View style={styles.sectionTitleText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {action && onPress ? (
        <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button">
          <Text style={styles.sectionAction}>{action}  ›</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function ActionButton({
  label,
  onPress,
  secondary = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  icon?: ComponentProps<typeof Ionicons>["name"];
}) {
  return (
    <Pressable onPress={onPress} style={[styles.actionButton, secondary && styles.actionButtonSecondary]} accessibilityRole="button">
      {icon ? <Ionicons name={icon} size={16} color={secondary ? colors.text : colors.background} /> : null}
      <Text style={[styles.actionButtonText, secondary && styles.actionButtonTextSecondary]}>{label}</Text>
    </Pressable>
  );
}

export function PublicationCard({ publication }: { publication: Publication }) {
  const saved = useLibbyStore((state) => state.savedIds.includes(publication.id));
  const toggleSaved = useLibbyStore((state) => state.toggleSaved);
  const progress = useLibbyStore((state) => state.progress[publication.id] ?? publication.progress ?? 0);
  const openPublication = () => router.push({ pathname: "/publication/[id]", params: { id: publication.id } });
  return (
    <View style={styles.publicationCard}>
      <Pressable onPress={openPublication} accessibilityRole="button" accessibilityLabel={`View ${publication.title}`}>
        <ImageBackground source={{ uri: publication.cover }} style={styles.cover} imageStyle={styles.coverImage}>
          <View style={styles.coverShade} />
          <View style={styles.coverCopy}>
            <Text style={styles.coverCategory}>{publication.category}</Text>
            <Text style={styles.coverTitle} numberOfLines={3}>{publication.title}</Text>
            <Text style={styles.coverAuthor} numberOfLines={1}>{publication.author}</Text>
          </View>
          {progress > 0 && progress < 100 ? <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progress}%` }]} /></View> : null}
        </ImageBackground>
      </Pressable>
      <View style={styles.cardTitleRow}>
        <Pressable style={styles.cardTitlePressable} onPress={openPublication}>
          <Text style={styles.cardTitle} numberOfLines={2}>{publication.title}</Text>
        </Pressable>
        <Pressable onPress={() => toggleSaved(publication.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel={saved ? "Remove from your library" : "Save to your library"}>
          <Ionicons name={saved ? "bookmark" : "bookmark-outline"} size={18} color={saved ? colors.accent : colors.muted} />
        </Pressable>
      </View>
      <Pressable onPress={() => router.push({ pathname: "/author/[id]", params: { id: publication.authorId } })}>
        <Text style={styles.cardByline}>{publication.author}</Text>
      </Pressable>
      <Text style={styles.cardMeta}>{publication.kind}  ·  {publication.minutes} min</Text>
    </View>
  );
}

export function AuthorCard({ author }: { author: Author }) {
  const followed = useLibbyStore((state) => state.followedAuthorIds.includes(author.id));
  const toggleFollow = useLibbyStore((state) => state.toggleFollow);
  const openAuthor = () => router.push({ pathname: "/author/[id]", params: { id: author.id } });
  return (
    <View style={styles.authorCard}>
      <Pressable onPress={openAuthor}><Image source={{ uri: author.avatar }} style={styles.authorAvatar} /></Pressable>
      <Pressable onPress={openAuthor}><Text style={styles.authorName}>{author.name}</Text></Pressable>
      <Text style={styles.authorRole}>{author.role}</Text>
      <Text style={styles.authorFollowers}>{author.followers} readers</Text>
      <Pressable onPress={() => toggleFollow(author.id)} style={[styles.followButton, followed && styles.followButtonActive]} accessibilityRole="button" accessibilityState={{ selected: followed }}>
        <Ionicons name={followed ? "checkmark" : "add"} size={15} color={followed ? colors.accent : colors.text} />
        <Text style={[styles.followText, followed && { color: colors.accent }]}>{followed ? "Following" : "Follow"}</Text>
      </Pressable>
    </View>
  );
}

export function PlaylistCard({ playlist }: { playlist: ReadingPlaylist }) {
  const backgroundColor = playlist.color === "forest" ? colors.forest : playlist.color === "amber" ? colors.amber : colors.lilac;
  return (
    <Link href={{ pathname: "/playlist/[id]", params: { id: playlist.id } }} asChild>
      <Pressable style={StyleSheet.flatten([styles.playlistCard, { backgroundColor }])}>
        <Ionicons name="musical-notes-outline" size={24} color={colors.accent} />
        <Text style={styles.playlistName} numberOfLines={2}>{playlist.name}</Text>
        <Text style={styles.playlistMeta}>{playlist.ids.length} reads · {playlist.by}</Text>
      </Pressable>
    </Link>
  );
}

export function PublicationRow({ publication }: { publication: Publication }) {
  const saved = useLibbyStore((state) => state.savedIds.includes(publication.id));
  const toggleSaved = useLibbyStore((state) => state.toggleSaved);
  const openPublication = () => router.push({ pathname: "/publication/[id]", params: { id: publication.id } });
  return (
    <View style={styles.publicationRow}>
      <Pressable onPress={openPublication}><Image source={{ uri: publication.cover }} style={styles.rowCover} /></Pressable>
      <Pressable style={styles.rowInfo} onPress={openPublication}>
        <Text style={styles.rowTitle} numberOfLines={2}>{publication.title}</Text>
        <Text style={styles.rowAuthor}>{publication.author}</Text>
        <Text style={styles.rowMeta}>{publication.kind} · {publication.minutes} min</Text>
      </Pressable>
      <Pressable onPress={() => toggleSaved(publication.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel={saved ? "Remove from your library" : "Save to your library"}>
        <Ionicons name={saved ? "bookmark" : "bookmark-outline"} size={19} color={saved ? colors.accent : colors.muted} />
      </Pressable>
    </View>
  );
}

export function MiniReader() {
  const [historyError, setHistoryError] = useState<string | null>(null);
  const id = useLibbyStore((state) => state.currentPublicationId);
  const savedPublication = useLibbyStore((state) => state.currentPublication);
  const progress = useLibbyStore((state) => state.progress);
  const setCurrentPublication = useLibbyStore((state) => state.setCurrentPublication);
  const setServerReadingHistory = useLibbyStore((state) => state.setServerReadingHistory);
  useEffect(() => {
    if (!isApiConfigured) return;
    let active = true;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) {
          if (active) setServerReadingHistory([]);
          return;
        }
        const response = await api.getReadingProgress({ page: 1, limit: 100 });
        const history = response.data.flatMap((item) => item.publication ? [{
          publicationId: item.publicationId,
          slug: item.publication.slug,
          title: item.publication.title,
          currentChapterId: item.currentChapterId,
          currentChapterTitle: item.currentChapter?.title ?? null,
          percentComplete: Number(item.percentComplete),
          lastReadAt: item.lastReadAt,
        }] : []);
        if (!active) return;
        setServerReadingHistory(history);
        const current = history.find((item) => item.percentComplete < 100);
        if (current) setCurrentPublication(await api.getPublication(current.slug));
      } catch (error) {
        if (active) {
          setHistoryError(error instanceof Error ? error.message : "Unable to sync reading history.");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [setCurrentPublication, setServerReadingHistory]);
  const publication = savedPublication?.id === id
    ? savedPublication
    : isApiConfigured ? undefined : publications.find((item) => item.id === id);
  if (!publication) return historyError ? <ErrorNotice message={`Couldn't sync reading history: ${historyError}`} /> : null;
  const percent = progress[publication.id] ?? publication.progress ?? 0;
  return (
    <View>
      {historyError ? <ErrorNotice message={`Couldn't sync reading history: ${historyError}`} /> : null}
      <Pressable onPress={() => router.push({ pathname: "/reader/[id]", params: { id: publication.id } })} style={styles.miniReader} accessibilityRole="button" accessibilityLabel={`Continue reading ${publication.title}, ${percent}% complete`}>
        <Image source={{ uri: publication.cover }} style={styles.miniCover} />
        <View style={styles.miniInfo}>
          <Text style={styles.miniLabel}>CONTINUE READING</Text>
          <Text style={styles.miniTitle} numberOfLines={1}>{publication.title}</Text>
          <View style={styles.miniProgressTrack}><View style={[styles.miniProgressFill, { width: `${percent}%` }]} /></View>
        </View>
        <Ionicons name="play" size={17} color={colors.accent} />
      </Pressable>
    </View>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  return <View style={styles.errorNotice}><Ionicons name="alert-circle-outline" size={17} color={colors.danger} /><Text style={styles.errorText}>{message}</Text></View>;
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <View style={styles.emptyState}><Ionicons name="book-outline" size={28} color={colors.accent} /><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyDetail}>{detail}</Text></View>;
}

export function findAuthor(id: string): Author | undefined {
  return authors.find((author) => author.id === id);
}

export function findPlaylist(id: string): ReadingPlaylist | undefined {
  return readingPlaylists.find((playlist) => playlist.id === id)
    ?? useLibbyStore.getState().playlists.find((playlist) => playlist.id === id);
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  topbar: { height: 58, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, backgroundColor: colors.panel },
  brand: { flexDirection: "row", alignItems: "center", gap: 9 },
  brandMark: { width: 31, height: 31, borderRadius: 10, borderBottomLeftRadius: 4, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  brandText: { color: colors.text, fontSize: 18, fontWeight: "800", letterSpacing: -0.7 },
  profileButton: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "#c0dc9b" },
  profileInitial: { color: "#223018", fontWeight: "800", fontSize: 12 },
  body: { flex: 1 },
  heading: { paddingTop: 27, paddingBottom: 8 },
  eyebrow: { color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.4, marginBottom: 8 },
  headingTitle: { color: colors.text, fontSize: 31, lineHeight: 38, fontFamily: serifFont },
  headingSubtitle: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 7 },
  sectionTitleRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 10, marginBottom: 14 },
  sectionTitleText: { flex: 1 },
  sectionTitle: { color: colors.text, fontSize: 20, fontFamily: serifFont },
  sectionSubtitle: { color: colors.subtle, fontSize: 11, marginTop: 4 },
  sectionAction: { color: colors.accent, fontSize: 11, fontWeight: "600", paddingBottom: 2 },
  chip: { minHeight: 34, paddingHorizontal: 13, alignItems: "center", justifyContent: "center", borderRadius: 999, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  chipTextSelected: { color: colors.background },
  actionButton: { minHeight: 44, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, backgroundColor: colors.accent, borderRadius: 8 },
  actionButtonSecondary: { backgroundColor: colors.elevated, borderWidth: 1, borderColor: colors.line },
  actionButtonText: { color: colors.background, fontSize: 13, fontWeight: "700" },
  actionButtonTextSecondary: { color: colors.text },
  publicationCard: { width: 156 },
  cover: { width: 156, height: 204, justifyContent: "flex-end", overflow: "hidden", backgroundColor: colors.elevated, borderRadius: 8 },
  coverImage: { borderRadius: 8 },
  coverShade: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(5, 10, 7, 0.42)" },
  coverCopy: { paddingHorizontal: 12, paddingBottom: 13, gap: 5 },
  coverCategory: { color: colors.accent, fontSize: 9, fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase" },
  coverTitle: { color: "#fff", fontFamily: serifFont, fontSize: 19, lineHeight: 23 },
  coverAuthor: { color: "rgba(255,255,255,0.82)", fontSize: 10 },
  progressTrack: { height: 3, backgroundColor: "rgba(255,255,255,0.4)" },
  progressFill: { height: 3, backgroundColor: colors.accent },
  cardTitleRow: { flexDirection: "row", alignItems: "flex-start", gap: 7, marginTop: 9 },
  cardTitlePressable: { flex: 1, minHeight: 35 },
  cardTitle: { color: "#e5e9e5", fontSize: 12, fontWeight: "700", lineHeight: 17 },
  cardByline: { color: colors.muted, fontSize: 11, marginTop: 4 },
  cardMeta: { color: colors.subtle, fontSize: 10, marginTop: 4 },
  authorCard: { width: 154, minHeight: 208, padding: 14, alignItems: "center", backgroundColor: colors.panel, borderRadius: 14, borderWidth: 1, borderColor: colors.line },
  authorAvatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.elevated, marginBottom: 9 },
  authorName: { color: colors.text, fontSize: 13, fontWeight: "700" },
  authorRole: { color: colors.muted, fontSize: 10, textAlign: "center", marginTop: 4 },
  authorFollowers: { color: colors.subtle, fontSize: 10, marginTop: 4 },
  followButton: { minHeight: 34, paddingHorizontal: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, borderWidth: 1, borderColor: "#414943", borderRadius: 999, marginTop: 12 },
  followButtonActive: { borderColor: "rgba(196,238,118,0.45)", backgroundColor: "rgba(196,238,118,0.08)" },
  followText: { color: colors.text, fontSize: 11, fontWeight: "600" },
  playlistCard: { width: 168, minHeight: 143, padding: 15, justifyContent: "space-between", borderRadius: 14 },
  playlistName: { color: "#fff", fontSize: 18, fontFamily: serifFont, lineHeight: 23 },
  playlistMeta: { color: "rgba(255,255,255,0.72)", fontSize: 10 },
  publicationRow: { minHeight: 92, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  rowCover: { width: 57, height: 73, borderRadius: 6, backgroundColor: colors.elevated },
  rowInfo: { flex: 1, gap: 4 },
  rowTitle: { color: colors.text, fontSize: 13, fontWeight: "700", lineHeight: 18 },
  rowAuthor: { color: colors.muted, fontSize: 11 },
  rowMeta: { color: colors.subtle, fontSize: 10 },
  miniReader: { minHeight: 60, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 11, backgroundColor: "#202520", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  miniCover: { width: 37, height: 43, borderRadius: 5, backgroundColor: colors.panel },
  miniInfo: { flex: 1, gap: 3 },
  miniLabel: { color: colors.accent, fontSize: 8, fontWeight: "800", letterSpacing: 1 },
  miniTitle: { color: colors.text, fontSize: 11, fontWeight: "600" },
  miniProgressTrack: { height: 2, backgroundColor: "#4a514b", marginTop: 2 },
  miniProgressFill: { height: 2, backgroundColor: colors.accent },
  errorNotice: { padding: 12, flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: "#2b211f", borderRadius: 8, marginTop: 12 },
  errorText: { flex: 1, color: "#f0c4bd", fontSize: 12, lineHeight: 17 },
  emptyState: { minHeight: 155, alignItems: "center", justifyContent: "center", gap: 8, padding: 20 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700", textAlign: "center" },
  emptyDetail: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
});

export const uiStyles = styles;
