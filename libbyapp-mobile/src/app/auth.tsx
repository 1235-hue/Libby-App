import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Page } from "../components/UI";
import { login, register } from "../services/auth";
import { colors, serifFont } from "../theme";

export default function AuthScreen() {
  const [registration, setRegistration] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setSubmitting(true);
    try {
      if (registration) {
        const result = await register({ displayName, username, email, password, confirmPassword });
        router.push({
          pathname: "./verify",
          params: {
            email,
            ...(result.developmentEmailVerificationToken
              ? { token: result.developmentEmailVerificationToken }
              : {}),
          },
        });
        return;
      }
      await login(email, password);
      router.replace("/profile");
    } catch (error) {
      Alert.alert("Authentication failed", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }}>
        <Text style={{ color: colors.subtle, fontSize: 9, fontWeight: "800", letterSpacing: 1.3, marginTop: 22 }}>ACCOUNT</Text>
        <Text style={{ color: colors.text, fontFamily: serifFont, fontSize: 31, marginTop: 8 }}>{registration ? "Create your account" : "Welcome back"}</Text>
        {registration ? (
          <View style={{ gap: 10, marginTop: 20 }}>
            <TextInput value={displayName} onChangeText={setDisplayName} placeholder="Full name" placeholderTextColor={colors.subtle} style={{ color: colors.text, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 13 }} />
            <TextInput value={username} onChangeText={(value) => setUsername(value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} autoCapitalize="none" placeholder="Username" placeholderTextColor={colors.subtle} style={{ color: colors.text, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 13 }} />
          </View>
        ) : null}
        <View style={{ gap: 10, marginTop: registration ? 10 : 20 }}>
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email address" placeholderTextColor={colors.subtle} style={{ color: colors.text, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 13 }} />
          <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" placeholderTextColor={colors.subtle} style={{ color: colors.text, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 13 }} />
          {registration ? <TextInput value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry placeholder="Confirm password" placeholderTextColor={colors.subtle} style={{ color: colors.text, borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 13 }} /> : null}
        </View>
        <Pressable disabled={submitting} onPress={() => void submit()} style={{ marginTop: 16, minHeight: 46, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent, borderRadius: 8, opacity: submitting ? 0.6 : 1 }}>
          <Text style={{ color: colors.background, fontWeight: "800" }}>{submitting ? "Please wait…" : registration ? "Create account" : "Log in"}</Text>
        </Pressable>
        {!registration ? (
          <View style={{ flexDirection: "row", justifyContent: "center", gap: 18, marginTop: 15 }}>
            <Pressable onPress={() => router.push("./forgot-password")}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>Forgot password?</Text>
            </Pressable>
            <Pressable onPress={() => router.push("./verify")}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>Resend verification</Text>
            </Pressable>
          </View>
        ) : null}
        <Pressable onPress={() => setRegistration(!registration)} style={{ alignItems: "center", paddingVertical: 18 }}>
          <Text style={{ color: colors.accent }}>{registration ? "Already have an account? Log in" : "New to LibbyApp? Create account"}</Text>
        </Pressable>
      </ScrollView>
    </Page>
  );
}
