import { Link, router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import {
  AuthorCard,
  ErrorNotice,
  Heading,
  Page,
  PlaylistCard,
  PublicationCard,
  SectionTitle,
} from "../../components/UI";
import { authors, publications, readingPlaylists } from "../../data";
import { useLibbyStore } from "../../store";
import { colors } from "../../theme";
import { usePublications } from "../../services/queries";
import { isApiConfigured } from "../../services/api";

export default function HomeScreen() {
  const { data: books, error } = usePublications();
  const savedIds = useLibbyStore((state) => state.savedIds);
  const followedAuthorIds = useLibbyStore((state) => state.followedAuthorIds);
  const progress = useLibbyStore((state) => state.progress);
  const serverHistory = useLibbyStore((state) => state.serverReadingHistory);
  const continueReading = isApiConfigured ? [] : publications.filter((book) => {
    const percent = progress[book.id] ?? book.progress ?? 0;
    return percent > 0 && percent < 100;
  });
  const catalogue = books ?? [];
  const recommended = [...catalogue]
    .filter((book) => !savedIds.includes(book.id))
    .sort(
      (left, right) =>
        Number(followedAuthorIds.includes(right.authorId)) -
        Number(followedAuthorIds.includes(left.authorId)),
    )
    .slice(0, 6);
  const followedReads = catalogue.filter((book) => followedAuthorIds.includes(book.authorId));
  const savedReads = publications.filter((book) => savedIds.includes(book.id));

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}>
        <Heading
          eyebrow={new Intl.DateTimeFormat("en", {
            weekday: "long",
            month: "long",
            day: "numeric",
          }).format(new Date()).toUpperCase()}
          title="Your next great read is here."
          subtitle="A little inspiration, chosen for your curious mind."
        />
        {error ? <ErrorNotice message={`Couldn't refresh publications: ${error.message}`} /> : null}
        {isApiConfigured && serverHistory.some((item) => item.percentComplete < 100) ? (
          <View style={{ marginTop: 28 }}>
            <SectionTitle title="Pick up where you left off" action="Your reading" onPress={() => router.push("/(tabs)/library")} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {serverHistory.filter((item) => item.percentComplete < 100).slice(0, 4).map((item) => (
                <Pressable key={item.publicationId} onPress={() => router.push({ pathname: "/reader/[id]", params: { id: item.slug } })} style={{ width: 190, minHeight: 112, padding: 13, justifyContent: "space-between", backgroundColor: colors.panel, borderRadius: 10, borderWidth: 1, borderColor: colors.line }}>
                  <View><Text numberOfLines={1} style={{ color: colors.subtle, fontSize: 9, fontWeight: "700" }}>{item.currentChapterTitle ?? "CONTINUE READING"}</Text><Text numberOfLines={2} style={{ color: colors.text, fontSize: 15, fontWeight: "700", marginTop: 7 }}>{item.title}</Text></View>
                  <View><View style={{ height: 3, backgroundColor: colors.line, borderRadius: 2 }}><View style={{ width: `${item.percentComplete}%`, height: 3, backgroundColor: colors.accent, borderRadius: 2 }} /></View><Text style={{ color: colors.muted, fontSize: 10, marginTop: 5 }}>{item.percentComplete}% complete</Text></View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}
        {!isApiConfigured && continueReading.length > 0 ? (
          <View style={{ marginTop: 28 }}>
            <SectionTitle title="Pick up where you left off" action="Your reading" onPress={() => router.push("/(tabs)/library")} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 13 }}>
              {continueReading.slice(0, 4).map((book) => <PublicationCard key={book.id} publication={book} />)}
            </ScrollView>
          </View>
        ) : null}
        <View style={{ marginTop: 28 }}>
          <SectionTitle title="Made for you" subtitle="A thoughtful mix based on what you love" action="Explore" onPress={() => router.push("/(tabs)/discover")} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 13 }}>
            {recommended.map((book) => <PublicationCard key={book.id} publication={book} />)}
          </ScrollView>
        </View>
        <View style={{ marginTop: 28 }}>
          <SectionTitle title="Fresh perspectives" subtitle="Voices worth making room for" action="Meet the authors" onPress={() => router.push("/(tabs)/discover")} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {authors.map((author) => <AuthorCard key={author.id} author={author} />)}
          </ScrollView>
        </View>
        <View style={{ marginTop: 28 }}>
          <SectionTitle title="Reading, in good company" subtitle="Curated paths through big ideas" action="All playlists" onPress={() => router.push("/playlist")} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {readingPlaylists.map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} />)}
          </ScrollView>
        </View>
        {followedReads.length > 0 ? (
          <View style={{ marginTop: 28 }}>
            <SectionTitle title="New from your people" subtitle="Latest from the authors you follow" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 13 }}>
              {followedReads.map((book) => <PublicationCard key={book.id} publication={book} />)}
            </ScrollView>
          </View>
        ) : null}
        {savedReads.length > 0 ? (
          <View style={{ marginTop: 28 }}>
            <SectionTitle title="Saved for a quieter moment" action="Your library" onPress={() => router.push("/(tabs)/library")} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 13 }}>
              {savedReads.map((book) => <PublicationCard key={book.id} publication={book} />)}
            </ScrollView>
          </View>
        ) : null}
        <Link href="/(tabs)/discover" style={{
          color: colors.muted,
          fontSize: 12,
          lineHeight: 19,
          marginTop: 30,
          padding: 16,
          backgroundColor: colors.panel,
          borderRadius: 12,
        }}>
          Reading travels well. Discover ideas from around the world, in your language.{" "}
          <Text style={{ color: colors.accent }}>Find your next perspective ›</Text>
        </Link>
      </ScrollView>
    </Page>
  );
}
