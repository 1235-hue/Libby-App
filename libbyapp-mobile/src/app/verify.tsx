import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput } from "react-native";
import { Page } from "../components/UI";
import { resendVerification, verifyEmail } from "../services/auth";
import { colors, serifFont } from "../theme";

export default function VerifyEmailScreen() {
  const params = useLocalSearchParams<{ email?: string; token?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [token, setToken] = useState(params.token ?? "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (params.email) setEmail(params.email);
    if (params.token) setToken(params.token);
  }, [params.email, params.token]);

  async function submit() {
    setSubmitting(true);
    try {
      if (token) {
        await verifyEmail(token.trim());
        Alert.alert("Email verified", "You can now log in to your account.", [
          { text: "Continue", onPress: () => router.replace("/auth") },
        ]);
      } else {
        const result = await resendVerification(email.trim());
        Alert.alert("Check your email", result.message);
        if (result.developmentEmailVerificationToken) {
          setToken(result.developmentEmailVerificationToken);
        }
      }
    } catch (error) {
      Alert.alert(
        "Verification failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}>
        <Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.3, marginTop: 22 }}>ACCOUNT</Text>
        <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 31, marginTop: 8 }}>
          {token ? "Verify your email" : "Resend verification"}
        </Text>
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 8 }}>
          {token
            ? "Confirm the email address you used to create your account."
            : "Enter your email and we’ll send a verification link if your account needs one."}
        </Text>
        {token ? (
          <TextInput
            accessibilityLabel="Verification token"
            autoCapitalize="none"
            value={token}
            onChangeText={setToken}
            placeholder="Verification token"
            placeholderTextColor={colors.subtle}
            style={{ color: colors.text, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 13, marginTop: 20 }}
          />
        ) : (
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
        )}
        <Pressable
          disabled={submitting || (!token && !email.trim())}
          onPress={() => void submit()}
          style={{ marginTop: 16, minHeight: 46, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent, borderRadius: 8, opacity: submitting ? 0.6 : 1 }}
        >
          <Text style={{ color: colors.background, fontWeight: "800" }}>
            {submitting ? "Please wait…" : token ? "Verify email" : "Send verification link"}
          </Text>
        </Pressable>
        {token ? (
          <Pressable onPress={() => setToken("")} style={{ alignItems: "center", paddingVertical: 15 }}>
            <Text style={{ color: colors.muted }}>Need a new link? Resend verification</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => router.replace("/auth")} style={{ alignItems: "center", paddingVertical: 18 }}>
          <Text style={{ color: colors.accent }}>Return to log in</Text>
        </Pressable>
      </ScrollView>
    </Page>
  );
}
