import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { EmptyState, ErrorNotice, Page } from "../../components/UI";
import { publications } from "../../data";
import { useLibbyStore } from "../../store";
import { colors, serifFont } from "../../theme";
import { usePublication } from "../../services/queries";

const passages = [
  "There is a particular kind of quiet that arrives just before the day begins. The kettle has not yet started to sing. The messages can wait. For a moment, the world is not asking you to be anywhere else.",
  "We have mistaken access for attention. Every question can be answered in seconds, every conversation is one notification away, and yet the things we care about most still ask for something slower: our presence.",
  "The quiet signal is not a voice from somewhere else. It is the small, steady thought that keeps returning when the noise falls away. Learning to hear it is less about finding a perfect silence than making a little room.",
];

export default function ReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: fetchedPublication, error } = usePublication(id ?? "");
  const publication = fetchedPublication ?? publications.find((item) => item.id === id);
  const percent = useLibbyStore((state) => state.progress[id ?? ""] ?? publication?.progress ?? 0);
  const readerTheme = useLibbyStore((state) => state.readerTheme);
  const fontSize = useLibbyStore((state) => state.fontSize);
  const setProgress = useLibbyStore((state) => state.setProgress);
  const setCurrentPublication = useLibbyStore((state) => state.setCurrentPublication);
  const toggleReaderTheme = useLibbyStore((state) => state.toggleReaderTheme);
  const setFontSize = useLibbyStore((state) => state.setFontSize);
  useEffect(() => {
    if (publication) {
      setCurrentPublication(publication);
      setProgress(publication.id, percent);
    }
  }, [publication, percent, setCurrentPublication, setProgress]);
  if (!publication) return <Page>{error ? <ErrorNotice message={`Couldn't load this publication: ${error.message}`} /> : null}<EmptyState title={error ? "We couldn't find that read" : "Loading your read"} detail={error ? "Return to your library and choose another publication." : "Your reading space is getting ready."} /></Page>;

  const palette =
    readerTheme === "light"
      ? { background: "#f3f0e9", text: "#24251f", muted: "#77766e", accent: "#58762e", panel: "#e7e2d7" }
      : readerTheme === "sepia"
        ? { background: "#29241d", text: "#e8dbc1", muted: "#b2a78d", accent: "#c4ee76", panel: "#373025" }
        : { background: colors.background, text: colors.text, muted: colors.muted, accent: colors.accent, panel: colors.panel };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top", "bottom"]}>
      <View style={{ minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: colors.line }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close reader">
          <Ionicons name="chevron-down" size={23} color={palette.muted} />
        </Pressable>
        <Text style={{ color: palette.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1 }}>READING</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <Pressable onPress={() => setFontSize(fontSize - 1)} accessibilityRole="button" accessibilityLabel="Decrease text size">
            <Text style={{ color: palette.text, fontSize: 14 }}>A−</Text>
          </Pressable>
          <Pressable onPress={() => setFontSize(fontSize + 1)} accessibilityRole="button" accessibilityLabel="Increase text size">
            <Text style={{ color: palette.text, fontSize: 17 }}>A+</Text>
          </Pressable>
          <Pressable onPress={toggleReaderTheme} accessibilityRole="button" accessibilityLabel="Change reader theme">
            <Ionicons name="contrast-outline" size={20} color={palette.muted} />
          </Pressable>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ maxWidth: 660, width: "100%", alignSelf: "center", paddingHorizontal: 25, paddingTop: 34, paddingBottom: 42 }}>
        {error ? <ErrorNotice message={`Using demo reader text: ${error.message}`} /> : null}
        <Text style={{ color: palette.accent, fontSize: 9, fontWeight: "800", letterSpacing: 1.4 }}>{publication.kind.toUpperCase()} · {publication.category.toUpperCase()}</Text>
        <Text style={{ color: palette.text, fontSize: 32, lineHeight: 39, fontFamily: serifFont, marginTop: 10 }}>{publication.title}</Text>
        <Text style={{ color: palette.muted, fontSize: 12, marginTop: 9 }}>{publication.author}</Text>
        <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 26 }} />
        <Text style={{ color: palette.text, fontSize: fontSize + 3, lineHeight: fontSize * 1.7, fontFamily: serifFont, marginBottom: 19 }}>{publication.description}</Text>
        {passages.map((passage, index) => (
          <Text key={index} style={{ color: palette.text, fontSize, lineHeight: fontSize * 1.75, marginBottom: 20 }}>
            {passage}
          </Text>
        ))}
        <Text style={{ color: palette.text, fontSize, lineHeight: fontSize * 1.75, marginBottom: 20 }}>
          {publication.description} {passages[1]}
        </Text>
        <View style={{ alignItems: "center", paddingTop: 4 }}>
          <Text style={{ color: palette.muted, fontSize: 11 }}>You’re {percent}% through this read.</Text>
          <View style={{ width: "100%", height: 3, backgroundColor: palette.panel, borderRadius: 2, marginTop: 10 }}>
            <View style={{ width: `${percent}%`, height: 3, backgroundColor: palette.accent, borderRadius: 2 }} />
          </View>
          <View style={{ flexDirection: "row", gap: 10, width: "100%", marginTop: 18 }}>
            <Pressable onPress={() => setProgress(publication.id, percent - 10)} disabled={percent === 0} style={{ flex: 1, minHeight: 45, alignItems: "center", justifyContent: "center", backgroundColor: palette.panel, borderRadius: 8, opacity: percent === 0 ? 0.45 : 1 }}>
              <Text style={{ color: palette.text, fontSize: 12, fontWeight: "600" }}>Previous section</Text>
            </Pressable>
            <Pressable onPress={() => setProgress(publication.id, percent + 10)} style={{ flex: 1, minHeight: 45, alignItems: "center", justifyContent: "center", backgroundColor: palette.accent, borderRadius: 8 }}>
              <Text style={{ color: readerTheme === "light" ? "#fff" : colors.background, fontSize: 12, fontWeight: "700" }}>{percent >= 100 ? "Finished" : "Next section"}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
