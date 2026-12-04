import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { Heading, Page, PlaylistCard, SectionTitle } from "../../components/UI";
import { readingPlaylists } from "../../data";
import { useLibbyStore } from "../../store";

export default function PlaylistsScreen() {
  const personalPlaylists = useLibbyStore((state) => state.playlists);
  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}>
        <Heading eyebrow="READING, IN GOOD COMPANY" title="Reading playlists" subtitle="Curated paths through big ideas." />
        <View style={{ marginTop: 20 }}>
          <SectionTitle title="Made for the moment" subtitle="Thoughtful collections to get you started" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 }}>
            {readingPlaylists.map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} />)}
          </View>
        </View>
        <View style={{ marginTop: 27 }}>
          <SectionTitle title="Your playlists" subtitle="Collections you’ve put together" />
          {personalPlaylists.length ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 }}>
              {personalPlaylists.map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} />)}
            </View>
          ) : (
            <Text onPress={() => router.push("/(tabs)/library")} style={{ color: "#9da69f", fontSize: 13, lineHeight: 20, paddingVertical: 12 }}>
              Start a collection from Your Library.
            </Text>
          )}
        </View>
      </ScrollView>
    </Page>
  );
}
