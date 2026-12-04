\
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { EmptyState, Page, PublicationCard, SectionTitle } from "../../components/UI";
import { authors, publications } from "../../data";
import { useLibbyStore } from "../../store";
import { colors, serifFont } from "../../theme";

export default function AuthorProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const author = authors.find((item) => item.id === id);
  const followed = useLibbyStore((state) => state.followedAuthorIds.includes(id ?? ""));
  const toggleFollow = useLibbyStore((state) => state.toggleFollow);
  if (!author) return <Page><EmptyState title="Author not found" detail="Discover another voice to follow." /></Page>;
  const works = publications.filter((item) => item.authorId === author.id);
  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}>
        <Pressable onPress={() => router.back()} style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingTop: 16 }}>
          <Ionicons name="arrow-back" size={17} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>Back</Text>
        </Pressable>
        <View style={{ alignItems: "center", paddingTop: 24, paddingBottom: 22 }}>
          <Image source={{ uri: author.avatar }} style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.elevated }} />
          <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 29, marginTop: 13 }}>{author.name}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>{author.role} · {author.category}</Text>
          <Text style={{ color: colors.subtle, fontSize: 11, marginTop: 6 }}>{author.followers} readers</Text>
          <Pressable
            onPress={() => toggleFollow(author.id)}
            style={{ minHeight: 40, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 18, marginTop: 15, backgroundColor: followed ? colors.elevated : colors.accent, borderRadius: 999, borderWidth: followed ? 1 : 0, borderColor: colors.line }}
            accessibilityRole="button"
            accessibilityState={{ selected: followed }}
          >
            <Ionicons name={followed ? "checkmark" : "add"} size={16} color={followed ? colors.accent : colors.background} />
            <Text style={{ color: followed ? colors.accent : colors.background, fontSize: 12, fontWeight: "700" }}>{followed ? "Following" : "Follow author"}</Text>
          </Pressable>
        </View>
        <View style={{ padding: 16, backgroundColor: colors.panel, borderRadius: 12 }}>
          <Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.2 }}>ABOUT</Text>
          <Text style={{ color: colors.text, fontSize: 14, lineHeight: 22, marginTop: 8 }}>{author.bio}</Text>
        </View>
        <View style={{ marginTop: 24 }}>
          <SectionTitle title="Published works" subtitle={`${works.length} reads`} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 13 }}>
            {works.map((book) => <PublicationCard key={book.id} publication={book} />)}
          </ScrollView>
        </View>
      </ScrollView>
    </Page>
  );
}
