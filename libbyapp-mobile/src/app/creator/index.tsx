import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { Page, SectionTitle } from "../../components/UI";
import { creatorApi, type CreatorBook } from "../../services/api";
import { colors, serifFont } from "../../theme";

export default function CreatorBooksScreen() {
  const [books, setBooks] = useState<CreatorBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setBooks(await creatorApi.listBooks());
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load your books.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  function openBook(id: string) {
    router.push({ pathname: "./[id]", params: { id } });
  }

  function changeStatus(book: CreatorBook, status: "publish" | "hide" | "draft") {
    Alert.alert(
      `${status === "publish" ? "Publish" : status === "hide" ? "Hide" : "Return"} book?`,
      book.title,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue",
          onPress: () => {
            void creatorApi.setBookStatus(book.id, status)
              .then(refresh)
              .catch((requestError: unknown) => {
                Alert.alert("Book update failed", requestError instanceof Error ? requestError.message : "Please try again.");
              });
          },
        },
      ],
    );
  }

  function deleteBook(book: CreatorBook) {
    Alert.alert("Delete book?", `Delete “${book.title}”? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void creatorApi.deleteBook(book.id)
            .then(refresh)
            .catch((requestError: unknown) => {
              Alert.alert("Book could not be deleted", requestError instanceof Error ? requestError.message : "Please try again.");
            });
        },
      },
    ]);
  }

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 23, paddingBottom: 35 }}>
        <Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.3 }}>YOUR CREATOR SPACE</Text>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 7 }}>
          <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 30 }}>Creator Studio</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create a book"
            onPress={() => openBook("new")}
            style={{ width: 42, height: 42, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent, borderRadius: 22 }}
          >
            <Ionicons name="add" size={24} color={colors.background} />
          </Pressable>
        </View>
        <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 6 }}>
          Create books, manage chapters, and publish when you are ready.
        </Text>
        <View style={{ marginTop: 25 }}>
          <SectionTitle title="Your books" subtitle={`${books.length} ${books.length === 1 ? "book" : "books"}`} />
          {loading ? <Text style={{ color: colors.muted, fontSize: 12 }}>Loading your books…</Text> : null}
          {error ? <Text accessibilityRole="alert" style={{ color: "#ff9a8b", fontSize: 12 }}>{error}</Text> : null}
          {!loading && !error && !books.length ? (
            <Pressable
              onPress={() => openBook("new")}
              style={{ alignItems: "center", paddingVertical: 28, paddingHorizontal: 18, backgroundColor: colors.panel, borderRadius: 10 }}
            >
              <Ionicons name="book-outline" size={25} color={colors.accent} />
              <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 20, marginTop: 10 }}>Start your first book</Text>
              <Text style={{ color: colors.muted, fontSize: 11, textAlign: "center", lineHeight: 17, marginTop: 6 }}>Add its details and chapters, then publish it for readers.</Text>
            </Pressable>
          ) : null}
          {books.map((book) => (
            <View key={book.id} style={{ flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}>
              {book.media[0]?.url
                ? <Image source={{ uri: book.media[0].url }} style={{ width: 48, height: 65, borderRadius: 5 }} />
                : <View style={{ width: 48, height: 65, alignItems: "center", justifyContent: "center", backgroundColor: colors.panel, borderRadius: 5 }}><Ionicons name="book-outline" size={20} color={colors.accent} /></View>}
              <Pressable onPress={() => openBook(book.id)} style={{ flex: 1 }}>
                <Text style={{ color: colors.accent, fontSize: 9, fontWeight: "800", letterSpacing: 0.8 }}>{book.status}</Text>
                <Text numberOfLines={2} style={{ color: colors.text, fontSize: 13, fontWeight: "700", marginTop: 4 }}>{book.title}</Text>
                <Text style={{ color: colors.muted, fontSize: 10, marginTop: 4 }}>{book.chapters.length} chapters · {book.languageCode}</Text>
              </Pressable>
              <Pressable onPress={() => openBook(book.id)} accessibilityRole="button" accessibilityLabel={`Manage ${book.title}`}>
                <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
              </Pressable>
            </View>
          ))}
          {books.map((book) => (
            <View key={`${book.id}-actions`} style={{ flexDirection: "row", justifyContent: "flex-end", gap: 18, paddingTop: 7 }}>
              {book.status === "PUBLISHED" ? (
                <Pressable onPress={() => changeStatus(book, "hide")}>
                  <Text style={{ color: colors.accent, fontSize: 10, fontWeight: "700" }}>Hide</Text>
                </Pressable>
              ) : book.status === "DRAFT" || book.status === "HIDDEN" ? (
                <Pressable onPress={() => changeStatus(book, "publish")}>
                  <Text style={{ color: colors.accent, fontSize: 10, fontWeight: "700" }}>Publish</Text>
                </Pressable>
              ) : null}
              {book.status !== "DRAFT" ? (
                <Pressable onPress={() => changeStatus(book, "draft")}>
                  <Text style={{ color: colors.muted, fontSize: 10 }}>Draft</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => deleteBook(book)}>
                <Text style={{ color: "#ff9a8b", fontSize: 10 }}>Delete</Text>
              </Pressable>
            </View>
          ))}
        </View>
      </ScrollView>
    </Page>
  );
}
