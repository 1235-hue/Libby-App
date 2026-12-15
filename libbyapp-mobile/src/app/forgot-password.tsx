import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput } from "react-native";
import { Page } from "../components/UI";
import { forgotPassword } from "../services/auth";
import { colors, serifFont } from "../theme";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setSubmitting(true);
    try {
      const result = await forgotPassword(email.trim());
      if (result.developmentResetToken) {
        router.push({
          pathname: "./reset-password",
          params: { token: result.developmentResetToken },
        });
      } else {
        Alert.alert("Check your email", result.message);
      }
    } catch (error) {
      Alert.alert(
        "Request failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}>
        <Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.3, marginTop: 22 }}>ACCOUNT RECOVERY</Text>
        <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 31, marginTop: 8 }}>Reset your password</Text>
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 8 }}>
          Enter your email. If an account exists, we’ll send a secure reset link.
        </Text>
        <TextInput
          accessibilityLabel="Email address"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          placeholder="Email address"
          placeholderTextColor={colors.subtle}
          style={{ color: colors.text, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 13, marginTop: 20 }}
        />
        <Pressable
          disabled={submitting || !email.trim()}
          onPress={() => void submit()}
          style={{ marginTop: 16, minHeight: 46, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent, borderRadius: 8, opacity: submitting ? 0.6 : 1 }}
        >
          <Text style={{ color: colors.background, fontWeight: "800" }}>
            {submitting ? "Please wait…" : "Send reset link"}
          </Text>
        </Pressable>
        <Pressable onPress={() => router.replace("/auth")} style={{ alignItems: "center", paddingVertical: 18 }}>
          <Text style={{ color: colors.accent }}>Return to log in</Text>
        </Pressable>
      </ScrollView>
    </Page>
  );
}
