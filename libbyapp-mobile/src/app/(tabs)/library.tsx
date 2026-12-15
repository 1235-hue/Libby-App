import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { EmptyState, Heading, Page, PublicationRow, SectionTitle } from "../../components/UI";
import { publications, readingPlaylists } from "../../data";
import { useLibbyStore } from "../../store";
import { colors, serifFont } from "../../theme";
import { isApiConfigured } from "../../services/api";

export default function LibraryScreen() {
  const savedIds = useLibbyStore((state) => state.savedIds);
  const progress = useLibbyStore((state) => state.progress);
  const serverHistory = useLibbyStore((state) => state.serverReadingHistory);
  const playlists = useLibbyStore((state) => state.playlists);
  const createPlaylist = useLibbyStore((state) => state.createPlaylist);
  const saved = publications.filter((item) => savedIds.includes(item.id));
  const reading = isApiConfigured ? [] : publications.filter((item) => {
    const percent = progress[item.id] ?? item.progress ?? 0;
    return percent > 0 && percent < 100;
  });
  const [modalVisible, setModalVisible] = useState(false);
  const [playlistName, setPlaylistName] = useState("");
  const [playlistDescription, setPlaylistDescription] = useState("");

  function submitPlaylist() {
    const name = playlistName.trim();
    if (!name) {
      Alert.alert("Give your playlist a name", "Add a name before creating the playlist.");
      return;
    }
    createPlaylist(name, playlistDescription.trim());
    setPlaylistName("");
    setPlaylistDescription("");
    setModalVisible(false);
  }

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}>
        <Heading eyebrow="YOUR SPACE" title="Your library" subtitle="Everything you’ve saved and started, together." />
        {isApiConfigured && serverHistory.length > 0 ? (
          <View style={{ marginTop: 20 }}>
            <SectionTitle title="Reading history" subtitle="Synced across web and mobile" />
            {serverHistory.map((item) => (
              <Pressable key={item.publicationId} onPress={() => router.push({ pathname: "/reader/[id]", params: { id: item.slug } })} style={{ minHeight: 72, paddingVertical: 11, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ color: colors.text, fontSize: 13, fontWeight: "700" }}>{item.title}</Text>
                  <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 10, marginTop: 4 }}>{item.currentChapterTitle ?? "No chapter saved"} · {item.percentComplete}% complete</Text>
                  <View style={{ height: 3, marginTop: 7, backgroundColor: colors.line, borderRadius: 2 }}><View style={{ width: `${item.percentComplete}%`, height: 3, backgroundColor: colors.accent, borderRadius: 2 }} /></View>
                </View>
                <Ionicons name="chevron-forward" size={17} color={colors.subtle} />
              </Pressable>
            ))}
          </View>
        ) : null}
        {!isApiConfigured && reading.length > 0 ? (
          <View style={{ marginTop: 20 }}>
            <SectionTitle title="Continue reading" />
            {reading.map((item) => <PublicationRow key={item.id} publication={item} />)}
          </View>
        ) : null}
        <View style={{ marginTop: 24 }}>
          <SectionTitle title="Saved publications" subtitle={`${saved.length} ${saved.length === 1 ? "read" : "reads"}`} />
          {saved.length ? saved.map((item) => <PublicationRow key={item.id} publication={item} />) : <EmptyState title="Your reading list is ready" detail="Save a publication to keep it close for later." />}
        </View>
        <View style={{ marginTop: 26 }}>
          <SectionTitle title="Reading playlists" subtitle="Collections for every kind of curious" />
          <Pressable onPress={() => setModalVisible(true)} style={{ minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 11, backgroundColor: colors.elevated, borderRadius: 8 }}>
            <Ionicons name="add" size={18} color={colors.accent} />
            <Text style={{ color: colors.text, fontSize: 13, fontWeight: "600" }}>Create a playlist</Text>
          </Pressable>
          {[...readingPlaylists, ...playlists].map((playlist) => (
            <Pressable key={playlist.id} onPress={() => router.push({ pathname: "/playlist/[id]", params: { id: playlist.id } })} style={{ minHeight: 65, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}>
              <View style={{ width: 42, height: 42, borderRadius: 8, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="musical-notes-outline" size={19} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: "700" }}>{playlist.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{playlist.ids.length} reads · {playlist.by}</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.subtle} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.65)" }}>
          <View style={{ padding: 22, paddingBottom: 36, backgroundColor: colors.panel, borderTopLeftRadius: 22, borderTopRightRadius: 22 }}>
            <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 24 }}>Create a playlist</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6, marginBottom: 16 }}>Gather a few reads for a thought worth following.</Text>
            <TextInput value={playlistName} onChangeText={setPlaylistName} placeholder="Playlist name" placeholderTextColor={colors.subtle} maxLength={160} style={{ color: colors.text, backgroundColor: colors.elevated, borderRadius: 8, paddingHorizontal: 13, paddingVertical: 13 }} />
            <TextInput value={playlistDescription} onChangeText={setPlaylistDescription} placeholder="A short description (optional)" placeholderTextColor={colors.subtle} maxLength={2000} style={{ color: colors.text, backgroundColor: colors.elevated, borderRadius: 8, paddingHorizontal: 13, paddingVertical: 13, marginTop: 10 }} />
            <View style={{ flexDirection: "row", gap: 10, marginTop: 15 }}>
              <Pressable onPress={() => setModalVisible(false)} style={{ flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 8, backgroundColor: colors.elevated }}>
                <Text style={{ color: colors.text, fontWeight: "600" }}>Cancel</Text>
              </Pressable>
              <Pressable onPress={submitPlaylist} style={{ flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 8, backgroundColor: colors.accent }}>
                <Text style={{ color: colors.background, fontWeight: "700" }}>Create playlist</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </Page>
  );
}
