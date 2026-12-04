import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { ActionButton, EmptyState, Heading, Page, PublicationRow } from "../../components/UI";
import { publications } from "../../data";
import { findPlaylist } from "../../components/UI";
import { useLibbyStore } from "../../store";
import { colors, serifFont } from "../../theme";

export default function PlaylistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const playlist = findPlaylist(id ?? "");
  const savedIds = useLibbyStore((state) => state.savedIds);
  const addToPlaylist = useLibbyStore((state) => state.addToPlaylist);
  const followedIds = useLibbyStore((state) => state.followedPlaylistIds);
  const togglePlaylistFollow = useLibbyStore((state) => state.togglePlaylistFollow);
  if (!playlist) return <Page><EmptyState title="Playlist not found" detail="Explore the reading playlists to find another collection." /></Page>;

  const items = playlist.ids.map((bookId) => publications.find((book) => book.id === bookId)).filter((book) => book !== undefined);
  const personal = playlist.by === "Alex Morgan";
  const following = followedIds.includes(playlist.id);
  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}>
        <Pressable onPress={() => router.back()} style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingTop: 16 }}>
          <Ionicons name="arrow-back" size={17} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>Back</Text>
        </Pressable>
        <View style={{ minHeight: 195, justifyContent: "flex-end", marginTop: 14, padding: 20, backgroundColor: playlist.color === "forest" ? colors.forest : playlist.color === "amber" ? colors.amber : colors.lilac, borderRadius: 18 }}>
          <Text style={{ color: colors.accent, fontSize: 9, fontWeight: "800", letterSpacing: 1.3 }}>READING PLAYLIST</Text>
          <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 31, marginTop: 8 }}>{playlist.name}</Text>
          <Text style={{ color: "#e1e4df", fontSize: 12, marginTop: 7 }}>{playlist.description}</Text>
          <Text style={{ color: "#bdc7be", fontSize: 11, marginTop: 9 }}>{playlist.by} · {items.length} reads</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 9, marginTop: 14 }}>
          <ActionButton label="Start reading" icon="book-outline" onPress={() => items[0] && router.push({ pathname: "/reader/[id]", params: { id: items[0].id } })} />
          {!personal ? <ActionButton label={following ? "Following" : "Follow"} icon={following ? "checkmark" : "add"} secondary onPress={() => togglePlaylistFollow(playlist.id)} /> : null}
        </View>
        <View style={{ marginTop: 24 }}>
          <Heading title="In this collection" subtitle="A few good ideas to spend time with." />
          {items.length ? items.map((item) => <PublicationRow key={item.id} publication={item} />) : <EmptyState title="This playlist is waiting for its first read" detail="Add publications from your library or discovery." />}
        </View>
        {personal ? (
          <View style={{ marginTop: 20 }}>
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: "700", marginBottom: 9 }}>Add a read</Text>
            {publications.filter((item) => !savedIds.includes(item.id) && !playlist.ids.includes(item.id)).slice(0, 3).map((item) => (
              <Pressable key={item.id} onPress={() => addToPlaylist(playlist.id, item.id)} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <Image source={{ uri: item.cover }} style={{ width: 40, height: 52, borderRadius: 5 }} />
                <View style={{ flex: 1 }}><Text style={{ color: colors.text, fontSize: 12, fontWeight: "600" }}>{item.title}</Text><Text style={{ color: colors.muted, fontSize: 10, marginTop: 3 }}>{item.author}</Text></View>
                <Ionicons name="add-circle-outline" size={20} color={colors.accent} />
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </Page>
  );
}
