import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { AuthorCard, Chip, ErrorNotice, Heading, Page, PlaylistCard, PublicationCard, SectionTitle } from "../../components/UI";
import { authors, categories, readingPlaylists } from "../../data";
import { usePublications } from "../../services/queries";
import { colors, serifFont } from "../../theme";

export default function DiscoverScreen() {
  const [category, setCategory] = useState("All");
  const { data: books, error } = usePublications({ category });
  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}>
        <Heading eyebrow="A WORLD OF IDEAS" title="Discover" subtitle="Follow your curiosity. There’s always another perspective." />
        {error ? <ErrorNotice message={`Couldn't load discoveries: ${error.message}`} /> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 15, paddingBottom: 5 }}>
          {categories.map((item) => <Chip key={item} label={item} selected={category === item} onPress={() => setCategory(item)} />)}
        </ScrollView>
        <View style={{ marginTop: 18, minHeight: 178, padding: 20, justifyContent: "flex-end", backgroundColor: "#263d31", borderRadius: 18 }}>
          <Text style={{ color: colors.accent, fontSize: 9, fontWeight: "800", letterSpacing: 1.2 }}>THIS WEEK'S COLLECTION</Text>
          <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 27, lineHeight: 33, marginTop: 9 }}>Small ideas.{"\n"}Wider horizons.</Text>
          <Text style={{ color: "#c3cec6", fontSize: 12, lineHeight: 18, marginTop: 8 }}>A handpicked reading journey through the things shaping our world.</Text>
        </View>
        <View style={{ marginTop: 26 }}>
          <SectionTitle title={category === "All" ? "A little of everything" : category} subtitle="A few thoughtful places to begin" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 19 }}>
            {books?.map((book) => <PublicationCard key={book.id} publication={book} />)}
          </View>
        </View>
        <View style={{ marginTop: 29 }}>
          <SectionTitle title="Meet the authors" subtitle="Independent voices with something to say" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {authors.map((author) => <AuthorCard key={author.id} author={author} />)}
          </ScrollView>
        </View>
        <View style={{ marginTop: 29 }}>
          <SectionTitle title="Reading playlists" subtitle="Curated paths through big ideas" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {readingPlaylists.map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} />)}
          </ScrollView>
        </View>
      </ScrollView>
    </Page>
  );
}
