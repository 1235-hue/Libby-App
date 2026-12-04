import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { EmptyState, ErrorNotice, Heading, Page, PublicationRow, uiStyles } from "../../components/UI";
import { usePublications } from "../../services/queries";
import { colors } from "../../theme";

export default function SearchScreen() {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const { data: results, error } = usePublications({ search });
  useEffect(() => {
    const timeout = setTimeout(() => setSearch(input), 250);
    return () => clearTimeout(timeout);
  }, [input]);
  return (
    <Page>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}>
        <Heading eyebrow="FIND YOUR NEXT READ" title="Search" subtitle="Ideas, voices, and stories worth your time." />
        <View style={{ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 13, marginTop: 18, backgroundColor: colors.panel, borderRadius: 8, borderWidth: 1, borderColor: colors.line }}>
          <Ionicons name="search-outline" size={19} color={colors.muted} />
          <TextInput value={input} onChangeText={setInput} placeholder="Search titles, authors, or topics" placeholderTextColor={colors.subtle} style={{ flex: 1, color: colors.text, paddingVertical: 12, fontSize: 14 }} returnKeyType="search" accessibilityLabel="Search publications" />
          {input ? <Text onPress={() => setInput("")} style={{ color: colors.muted, padding: 5 }}>Clear</Text> : null}
        </View>
        {error ? <ErrorNotice message={`Search failed: ${error.message}`} /> : null}
        <View style={{ marginTop: 23 }}>
          <Text style={uiStyles.sectionTitle}>{search ? "Results" : "Popular right now"}</Text>
          {results?.length ? results.map((publication) => <PublicationRow key={publication.id} publication={publication} />) : <EmptyState title="No reads found" detail="Try another title, author, or topic." />}
        </View>
      </ScrollView>
    </Page>
  );
}
