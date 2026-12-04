import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Page } from "../components/UI";
import { useLibbyStore } from "../store";
import { colors, serifFont } from "../theme";

function SettingRow({
  icon,
  title,
  description,
  onPress,
  trailing,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  onPress?: () => void;
  trailing?: ReactNode;
}) {
  return (
    <Pressable onPress={onPress} style={{ minHeight: 68, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}>
      <Ionicons name={icon} size={19} color={colors.accent} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 13, fontWeight: "600" }}>{title}</Text>
        <Text style={{ color: colors.muted, fontSize: 10, marginTop: 3 }}>{description}</Text>
      </View>
      {trailing ?? <Ionicons name="chevron-forward" size={16} color={colors.subtle} />}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const readerTheme = useLibbyStore((state) => state.readerTheme);
  const fontSize = useLibbyStore((state) => state.fontSize);
  const toggleReaderTheme = useLibbyStore((state) => state.toggleReaderTheme);
  const setFontSize = useLibbyStore((state) => state.setFontSize);
  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}>
        <Pressable onPress={() => router.back()} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingTop: 18 }}>
          <Ionicons name="arrow-back" size={18} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>Profile</Text>
        </Pressable>
        <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 31, marginTop: 17 }}>Settings</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>Make your reading space feel like yours.</Text>
        <Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.3, marginTop: 28, marginBottom: 5 }}>READING PREFERENCES</Text>
        <SettingRow icon="contrast-outline" title="Reader theme" description={`${readerTheme[0].toUpperCase()}${readerTheme.slice(1)} · tap to cycle themes`} onPress={toggleReaderTheme} trailing={<Text style={{ color: colors.accent, fontSize: 12 }}>Change</Text>} />
        <SettingRow icon="text-outline" title="Text size" description={`Reader text is ${fontSize} pt`} trailing={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Pressable onPress={() => setFontSize(fontSize - 1)} accessibilityRole="button" accessibilityLabel="Decrease text size"><Text style={{ color: colors.accent, fontSize: 19 }}>−</Text></Pressable>
            <Text style={{ color: colors.text, fontSize: 12 }}>{fontSize}</Text>
            <Pressable onPress={() => setFontSize(fontSize + 1)} accessibilityRole="button" accessibilityLabel="Increase text size"><Text style={{ color: colors.accent, fontSize: 19 }}>+</Text></Pressable>
          </View>
        } />
        <Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.3, marginTop: 28, marginBottom: 5 }}>ACCOUNT</Text>
        <SettingRow icon="person-outline" title="Profile" description="Your reader profile and activity" onPress={() => router.push("/profile")} />
        <SettingRow icon="lock-closed-outline" title="Privacy" description="Manage your profile and reading privacy" onPress={() => Alert.alert("Privacy", "Profile privacy controls are available when account sync is connected.")} />
        <Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.3, marginTop: 28, marginBottom: 5 }}>ABOUT</Text>
        <SettingRow icon="information-circle-outline" title="LibbyApp" description="Version 1.0.0 · thoughtful reading, together" onPress={() => Alert.alert("LibbyApp", "A calm, discovery-led reading experience.")} />
      </ScrollView>
    </Page>
  );
}
