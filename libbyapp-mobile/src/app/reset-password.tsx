import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput } from "react-native";
import { Page } from "../components/UI";
import { resetPassword } from "../services/auth";
import { colors, serifFont } from "../theme";

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ token?: string }>();
  const [token, setToken] = useState(params.token ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (params.token) setToken(params.token);
  }, [params.token]);

  async function submit() {
    setSubmitting(true);
    try {
      await resetPassword({ token: token.trim(), password, confirmPassword });
      Alert.alert("Password updated", "Log in using your new password.", [
        { text: "Continue", onPress: () => router.replace("/auth") },
      ]);
    } catch (error) {
      Alert.alert(
        "Reset failed",
        error instanceof Error ? error.message : "Please request a new reset link.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}>
        <Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.3, marginTop: 22 }}>ACCOUNT RECOVERY</Text>
        <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 31, marginTop: 8 }}>Choose a new password</Text>
        <TextInput
          accessibilityLabel="Reset token"
          autoCapitalize="none"
          value={token}
          onChangeText={setToken}
          placeholder="Reset token"
          placeholderTextColor={colors.subtle}
          style={{ color: colors.text, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 13, marginTop: 20 }}
        />
        <TextInput
          accessibilityLabel="New password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          placeholder="New password (at least 12 characters)"
          placeholderTextColor={colors.subtle}
          style={{ color: colors.text, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 13, marginTop: 10 }}
        />
        <TextInput
          accessibilityLabel="Confirm new password"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Confirm new password"
          placeholderTextColor={colors.subtle}
          style={{ color: colors.text, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 13, marginTop: 10 }}
        />
        <Pressable
          disabled={submitting || !token || !password || !confirmPassword}
          onPress={() => void submit()}
          style={{ marginTop: 16, minHeight: 46, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent, borderRadius: 8, opacity: submitting ? 0.6 : 1 }}
        >
          <Text style={{ color: colors.background, fontWeight: "800" }}>
            {submitting ? "Please wait…" : "Update password"}
          </Text>
        </Pressable>
        <Pressable onPress={() => router.push("./forgot-password")} style={{ alignItems: "center", paddingVertical: 18 }}>
          <Text style={{ color: colors.muted }}>Request a new reset link</Text>
        </Pressable>
      </ScrollView>
    </Page>
  );
}
