import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { Page, PublicationRow, SectionTitle } from "../components/UI";
import { authors, publications } from "../data";
import { useLibbyStore } from "../store";
import { colors, serifFont } from "../theme";

export default function ProfileScreen() {
  const savedIds = useLibbyStore((state) => state.savedIds);
  const followedIds = useLibbyStore((state) => state.followedAuthorIds);
  const progress = useLibbyStore((state) => state.progress);
  const followedAuthors = authors.filter((author) => followedIds.includes(author.id));
  const recent = publications.filter((book) => (progress[book.id] ?? book.progress ?? 0) > 0);
  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 19 }}>
          <Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.3 }}>YOUR READING LIFE</Text>
          <Pressable onPress={() => router.push("/settings")} accessibilityRole="button" accessibilityLabel="Settings">
            <Ionicons name="settings-outline" size={20} color={colors.muted} />
          </Pressable>
        </View>
        <View style={{ alignItems: "center", paddingVertical: 23 }}>
          <View style={{ width: 76, height: 76, alignItems: "center", justifyContent: "center", borderRadius: 38, backgroundColor: "#c0dc9b" }}>
            <Text style={{ color: "#223018", fontSize: 25, fontWeight: "800" }}>A</Text>
          </View>
          <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 28, marginTop: 11 }}>Alex Morgan</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Reader account · @alexmorgan</Text>
          <Text style={{ color: colors.muted, fontSize: 12, textAlign: "center", lineHeight: 18, marginTop: 13, maxWidth: 300 }}>
            Curious about technology, climate, and the small things that make a life.
          </Text>
        </View>
        <View style={{ flexDirection: "row", gap: 9 }}>
          {[
            { value: savedIds.length, label: "Saved" },
            { value: followedAuthors.length, label: "Following" },
            { value: Object.keys(progress).length, label: "In progress" },
          ].map((stat) => (
            <View key={stat.label} style={{ flex: 1, minHeight: 69, alignItems: "center", justifyContent: "center", backgroundColor: colors.panel, borderRadius: 10 }}>
              <Text style={{ color: colors.accent, fontSize: 18, fontWeight: "700" }}>{stat.value}</Text>
              <Text style={{ color: colors.muted, fontSize: 10, marginTop: 3 }}>{stat.label}</Text>
            </View>
          ))}
        </View>
        <View style={{ marginTop: 25 }}>
          <SectionTitle title="Following" subtitle="Writers whose work you enjoy" />
          {followedAuthors.length ? followedAuthors.map((author) => (
            <Pressable key={author.id} onPress={() => router.push({ pathname: "/author/[id]", params: { id: author.id } })} style={{ minHeight: 58, flexDirection: "row", alignItems: "center", gap: 10, borderBottomWidth: 1, borderBottomColor: colors.line }}>
              <Image source={{ uri: author.avatar }} style={{ width: 39, height: 39, borderRadius: 20 }} />
              <View style={{ flex: 1 }}><Text style={{ color: colors.text, fontSize: 12, fontWeight: "700" }}>{author.name}</Text><Text style={{ color: colors.muted, fontSize: 10, marginTop: 3 }}>{author.role}</Text></View>
              <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
            </Pressable>
          )) : <Text style={{ color: colors.muted, fontSize: 12 }}>Follow an author to see them here.</Text>}
        </View>
        {recent.length > 0 ? (
          <View style={{ marginTop: 25 }}>
            <SectionTitle title="Recently reading" />
            {recent.map((book) => <PublicationRow key={book.id} publication={book} />)}
          </View>
        ) : null}
        <Pressable onPress={() => router.push("/settings")} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 51, marginTop: 24 }}>
          <Ionicons name="settings-outline" size={19} color={colors.muted} />
          <Text style={{ flex: 1, color: colors.text, fontSize: 13 }}>Settings and reading preferences</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
        </Pressable>
      </ScrollView>
    </Page>
  );
}
