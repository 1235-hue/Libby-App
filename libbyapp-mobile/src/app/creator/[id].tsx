import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Page, SectionTitle } from "../../components/UI";
import {
  creatorApi,
  uploadCreatorCover,
  type CreatorBook,
  type CreatorChapter,
  type CreatorBookInput,
} from "../../services/api";
import { colors, serifFont } from "../../theme";

const fieldStyle = {
  color: colors.text,
  borderWidth: 1,
  borderColor: colors.line,
  borderRadius: 8,
  padding: 12,
  marginTop: 8,
} as const;

export default function CreatorBookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === "new";
  const [book, setBook] = useState<CreatorBook | null>(null);
  const [form, setForm] = useState<CreatorBookInput>({
    title: "",
    languageCode: "en",
    access: "FREE",
    currency: "USD",
  });
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [chapterId, setChapterId] = useState<string | null>(null);
  const [chapterTitle, setChapterTitle] = useState("");
  const [chapterBody, setChapterBody] = useState("");
  const [chapterIsFree, setChapterIsFree] = useState(true);

  async function refreshBook(bookId: string) {
    const updated = await creatorApi.getBook(bookId);
    setBook(updated);
    setForm({
      title: updated.title,
      subtitle: updated.subtitle,
      description: updated.description,
      languageCode: updated.languageCode,
      isbn: updated.isbn,
      pageCount: updated.pageCount,
      access: updated.access,
      priceMinor: updated.priceMinor,
      currency: updated.currency,
    });
  }

  useEffect(() => {
    if (isNew || !id) return;
    let active = true;
    setLoading(true);
    void creatorApi.getBook(id)
      .then((loaded) => {
        if (!active) return;
        setBook(loaded);
        setForm({
          title: loaded.title,
          subtitle: loaded.subtitle,
          description: loaded.description,
          languageCode: loaded.languageCode,
          isbn: loaded.isbn,
          pageCount: loaded.pageCount,
          access: loaded.access,
          priceMinor: loaded.priceMinor,
          currency: loaded.currency,
        });
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Could not load this book.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id, isNew]);

  function updateForm<Key extends keyof CreatorBookInput>(key: Key, value: CreatorBookInput[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveBook() {
    if (!form.title.trim()) {
      setError("Enter a book title before saving.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const input = { ...form, title: form.title.trim() };
      const saved = book
        ? await creatorApi.updateBook(book.id, input)
        : await creatorApi.createBook(input);
      setBook(saved);
      setForm({ ...input });
      if (!book) router.replace({ pathname: "./[id]", params: { id: saved.id } });
      Alert.alert(book ? "Book saved" : "Book created", "Your book details have been saved.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save this book.");
    } finally {
      setBusy(false);
    }
  }

  async function setBookStatus(status: "publish" | "hide" | "draft") {
    if (!book) return;
    setBusy(true);
    try {
      setBook(await creatorApi.setBookStatus(book.id, status));
      Alert.alert("Book updated", status === "publish" ? "The book is published." : status === "hide" ? "The book is hidden from readers." : "The book is now a draft.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not update the book.");
    } finally {
      setBusy(false);
    }
  }

  async function chooseCover() {
    if (!book) {
      setError("Save the book before uploading its cover.");
      return;
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Allow photo library access to choose a cover image.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.9,
      base64: true,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset) return;
    setBusy(true);
    setError("");
    try {
      await uploadCreatorCover(book.id, asset);
      await refreshBook(book.id);
      Alert.alert("Cover uploaded", "The book cover is now attached.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not upload the cover.");
    } finally {
      setBusy(false);
    }
  }

  function selectChapter(chapter: CreatorChapter) {
    setChapterId(chapter.id);
    setChapterTitle(chapter.title);
    setChapterBody(chapter.body ?? "");
    setChapterIsFree(chapter.isFree);
  }

  function clearChapter() {
    setChapterId(null);
    setChapterTitle("");
    setChapterBody("");
    setChapterIsFree(true);
  }

  async function saveChapter() {
    if (!book || !chapterTitle.trim()) {
      setError("Enter a chapter title before saving.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const input = { title: chapterTitle.trim(), body: chapterBody, isFree: chapterIsFree };
      if (chapterId) await creatorApi.updateChapter(book.id, chapterId, input);
      else await creatorApi.createChapter(book.id, input);
      await refreshBook(book.id);
      clearChapter();
      Alert.alert("Chapter saved", "Your chapter has been saved as a draft.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save this chapter.");
    } finally {
      setBusy(false);
    }
  }

  async function chapterStatus(chapter: CreatorChapter, status: "publish" | "hide" | "draft") {
    if (!book) return;
    try {
      await creatorApi.setChapterStatus(book.id, chapter.id, status);
      await refreshBook(book.id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not change chapter status.");
    }
  }

  function deleteChapter(chapter: CreatorChapter) {
    if (!book) return;
    Alert.alert("Delete chapter?", `Delete “${chapter.title}”?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void creatorApi.deleteChapter(book.id, chapter.id)
            .then(() => refreshBook(book.id))
            .then(() => { if (chapterId === chapter.id) clearChapter(); })
            .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : "Could not delete the chapter."));
        },
      },
    ]);
  }

  async function moveChapter(chapter: CreatorChapter, offset: -1 | 1) {
    if (!book) return;
    const ordered = [...book.chapters].sort((a, b) => a.position - b.position);
    const index = ordered.findIndex((item) => item.id === chapter.id);
    const target = index + offset;
    if (target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    try {
      setBook(await creatorApi.reorderChapters(book.id, ordered.map((item) => item.id)));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not reorder chapters.");
    }
  }

  if (loading) {
    return <Page><Text style={{ color: colors.muted, padding: 24 }}>Loading book…</Text></Page>;
  }

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40 }}>
        <Pressable onPress={() => router.back()} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Ionicons name="arrow-back" size={17} color={colors.accent} />
          <Text style={{ color: colors.accent, fontSize: 12 }}>Creator Studio</Text>
        </Pressable>
        <Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.2, marginTop: 22 }}>BOOK WORKSPACE</Text>
        <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 30, marginTop: 5 }}>{book?.title ?? "Create a book"}</Text>
        {book ? <Text style={{ color: colors.muted, fontSize: 11, marginTop: 5 }}>Status: {book.status}</Text> : null}
        {error ? <Text accessibilityRole="alert" style={{ color: "#ff9a8b", fontSize: 12, marginTop: 10 }}>{error}</Text> : null}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 17 }}>
          <ActionButton label="Save details" onPress={() => void saveBook()} disabled={busy} />
          {book && (book.status === "DRAFT" || book.status === "HIDDEN") ? <ActionButton label="Publish book" onPress={() => void setBookStatus("publish")} disabled={busy} primary /> : null}
          {book?.status === "PUBLISHED" ? <ActionButton label="Hide book" onPress={() => void setBookStatus("hide")} disabled={busy} /> : null}
          {book && book.status !== "DRAFT" ? <ActionButton label="Return to draft" onPress={() => void setBookStatus("draft")} disabled={busy} /> : null}
        </View>

        <View style={{ marginTop: 23 }}>
          <SectionTitle title="Book metadata" />
          <TextInput accessibilityLabel="Book title" maxLength={300} value={form.title} onChangeText={(value) => updateForm("title", value)} placeholder="Title" placeholderTextColor={colors.subtle} style={fieldStyle} />
          <TextInput accessibilityLabel="Subtitle" maxLength={500} value={form.subtitle ?? ""} onChangeText={(value) => updateForm("subtitle", value)} placeholder="Subtitle" placeholderTextColor={colors.subtle} style={fieldStyle} />
          <TextInput accessibilityLabel="Description" multiline maxLength={10000} value={form.description ?? ""} onChangeText={(value) => updateForm("description", value)} placeholder="Description" placeholderTextColor={colors.subtle} style={[fieldStyle, { minHeight: 88, textAlignVertical: "top" }]} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput accessibilityLabel="Language code" maxLength={16} value={form.languageCode ?? "en"} onChangeText={(value) => updateForm("languageCode", value)} placeholder="Language (en)" placeholderTextColor={colors.subtle} style={[fieldStyle, { flex: 1 }]} />
            <TextInput accessibilityLabel="ISBN" maxLength={17} value={form.isbn ?? ""} onChangeText={(value) => updateForm("isbn", value || null)} placeholder="ISBN" placeholderTextColor={colors.subtle} style={[fieldStyle, { flex: 1 }]} />
          </View>
          <TextInput accessibilityLabel="Page count" keyboardType="number-pad" value={form.pageCount == null ? "" : String(form.pageCount)} onChangeText={(value) => updateForm("pageCount", value ? Number(value) : null)} placeholder="Page count" placeholderTextColor={colors.subtle} style={fieldStyle} />
          <Pressable onPress={() => updateForm("access", form.access === "FREE" ? "FREEMIUM" : form.access === "FREEMIUM" ? "PREMIUM" : "FREE")} style={{ minHeight: 45, justifyContent: "center", marginTop: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 8 }}>
            <Text style={{ color: colors.text, fontSize: 12 }}>Access: {form.access ?? "FREE"} (tap to change)</Text>
          </Pressable>
          {form.access !== "FREE" ? (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TextInput accessibilityLabel="Price in minor units" keyboardType="number-pad" value={form.priceMinor == null ? "" : String(form.priceMinor)} onChangeText={(value) => updateForm("priceMinor", value ? Number(value) : null)} placeholder="Price (minor units)" placeholderTextColor={colors.subtle} style={[fieldStyle, { flex: 1 }]} />
              <TextInput accessibilityLabel="Currency" maxLength={3} value={form.currency ?? ""} onChangeText={(value) => updateForm("currency", value.toUpperCase())} placeholder="USD" placeholderTextColor={colors.subtle} style={[fieldStyle, { width: 88 }]} />
            </View>
          ) : null}
          <Pressable onPress={() => void saveBook()} disabled={busy} style={{ minHeight: 45, alignItems: "center", justifyContent: "center", marginTop: 12, backgroundColor: colors.panel, borderRadius: 8 }}>
            <Text style={{ color: colors.accent, fontWeight: "800", fontSize: 12 }}>Save book details</Text>
          </Pressable>
        </View>

        <View style={{ marginTop: 24 }}>
          <SectionTitle title="Cover image" subtitle="JPG, PNG, WebP, or AVIF · Up to 5 MB" />
          {book?.media[0]?.url ? <Image source={{ uri: book.media[0].url }} style={{ width: 130, height: 174, borderRadius: 8, marginTop: 10 }} /> : null}
          <Pressable onPress={() => void chooseCover()} disabled={busy || !book} style={{ minHeight: 45, alignItems: "center", justifyContent: "center", marginTop: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 8, opacity: book ? 1 : 0.5 }}>
            <Text style={{ color: colors.text, fontSize: 12 }}>{book?.media[0]?.url ? "Replace cover" : "Choose cover image"}</Text>
          </Pressable>
        </View>

        {book ? (
          <View style={{ marginTop: 25 }}>
            <SectionTitle title="Chapters" subtitle={`${book.chapters.length} chapters · Publish a chapter before publishing the book`} />
            <View style={{ marginTop: 10, padding: 13, backgroundColor: colors.panel, borderRadius: 9 }}>
              <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 18, marginBottom: 10 }}>{chapterId ? "Edit chapter" : "New chapter"}</Text>
              <TextInput accessibilityLabel="Chapter title" maxLength={300} value={chapterTitle} onChangeText={setChapterTitle} placeholder="Chapter title" placeholderTextColor={colors.subtle} style={fieldStyle} />
              <TextInput accessibilityLabel="Chapter content" multiline value={chapterBody} onChangeText={setChapterBody} placeholder="Chapter content" placeholderTextColor={colors.subtle} style={[fieldStyle, { minHeight: 130, textAlignVertical: "top" }]} />
              <Pressable onPress={() => setChapterIsFree((value) => !value)} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 }}>
                <Ionicons name={chapterIsFree ? "checkbox" : "square-outline"} size={18} color={colors.accent} />
                <Text style={{ color: colors.muted, fontSize: 11 }}>Free sample chapter</Text>
              </Pressable>
              <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                <ActionButton label={chapterId ? "Save chapter" : "Add chapter"} onPress={() => void saveChapter()} disabled={busy} primary />
                {chapterId ? <ActionButton label="Cancel" onPress={clearChapter} disabled={busy} /> : null}
              </View>
            </View>
            {book.chapters.map((chapter, index) => (
              <View key={chapter.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={{ color: colors.subtle, width: 22 }}>{index + 1}.</Text>
                  <Pressable onPress={() => selectChapter(chapter)} style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: 12, fontWeight: "700" }}>{chapter.title}</Text>
                    <Text style={{ color: colors.muted, fontSize: 9, marginTop: 3 }}>{chapter.status} · {chapter.wordCount ?? 0} words</Text>
                  </Pressable>
                  <Pressable disabled={index === 0} onPress={() => void moveChapter(chapter, -1)} accessibilityLabel="Move chapter up"><Ionicons name="arrow-up" size={17} color={index === 0 ? colors.subtle : colors.accent} /></Pressable>
                  <Pressable disabled={index === book.chapters.length - 1} onPress={() => void moveChapter(chapter, 1)} accessibilityLabel="Move chapter down"><Ionicons name="arrow-down" size={17} color={index === book.chapters.length - 1 ? colors.subtle : colors.accent} /></Pressable>
                </View>
                <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 16, marginTop: 10 }}>
                  <Pressable onPress={() => selectChapter(chapter)}><Text style={{ color: colors.accent, fontSize: 10 }}>Edit</Text></Pressable>
                  <Pressable onPress={() => void chapterStatus(chapter, chapter.status === "PUBLISHED" ? "hide" : "publish")}><Text style={{ color: colors.accent, fontSize: 10 }}>{chapter.status === "PUBLISHED" ? "Hide" : "Publish"}</Text></Pressable>
                  {chapter.status !== "DRAFT" ? <Pressable onPress={() => void chapterStatus(chapter, "draft")}><Text style={{ color: colors.muted, fontSize: 10 }}>Draft</Text></Pressable> : null}
                  <Pressable onPress={() => deleteChapter(chapter)}><Text style={{ color: "#ff9a8b", fontSize: 10 }}>Delete</Text></Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </Page>
  );
}

function ActionButton({
  label,
  onPress,
  disabled,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  disabled: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={{ minHeight: 39, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, backgroundColor: primary ? colors.accent : colors.panel, borderRadius: 8, opacity: disabled ? 0.55 : 1 }}
    >
      <Text style={{ color: primary ? colors.background : colors.text, fontSize: 11, fontWeight: "700" }}>{label}</Text>
    </Pressable>
  );
}
