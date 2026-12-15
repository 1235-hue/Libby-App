import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Page } from "../components/UI";
import {
  listAdminUsers,
  promoteAdminUser,
  revokeAdminUser,
  type AdminUser,
  type AdminUserPage,
} from "../services/api";
import { getStoredUser } from "../services/auth";
import { colors } from "../theme";

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : "The request failed.";
}

export default function AdminScreen() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [result, setResult] = useState<AdminUserPage | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadUsers() {
      setLoading(true);
      setError(null);
      try {
        const user = await getStoredUser();
        if (!active) return;
        const admin = user?.role === "ADMIN";
        setIsAdmin(admin);
        if (!admin) return;
        setResult(await listAdminUsers({ page, limit: 20, search }));
      } catch (requestError: unknown) {
        if (active) setError(messageFrom(requestError));
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadUsers();
    return () => {
      active = false;
    };
  }, [page, search]);

  async function changeRole(user: AdminUser) {
    setBusyUserId(user.id);
    setError(null);
    try {
      const updated = user.role === "READER"
        ? await promoteAdminUser(user.id)
        : await revokeAdminUser(user.id);
      setResult((current) => current && ({
        ...current,
        data: current.data.map((item) => item.id === updated.id ? updated : item),
      }));
    } catch (requestError: unknown) {
      setError(messageFrom(requestError));
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <Page>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}>
        <Text style={{ color: colors.text, fontSize: 24, fontWeight: "700" }}>Manage users</Text>
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 6 }}>
          Grant or revoke Author access. Role changes are recorded in the audit log.
        </Text>
        {!isAdmin && !loading ? (
          <Text style={{ color: colors.muted, marginTop: 24 }}>Administrator access is required.</Text>
        ) : null}
        {isAdmin ? (
          <>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 18 }}>
              <TextInput
                accessibilityLabel="Search users"
                placeholder="Search username or email"
                placeholderTextColor={colors.subtle}
                value={searchInput}
                onChangeText={setSearchInput}
                onSubmitEditing={() => { setPage(1); setSearch(searchInput.trim()); }}
                returnKeyType="search"
                style={{ flex: 1, color: colors.text, backgroundColor: colors.panel, borderRadius: 8, paddingHorizontal: 12, minHeight: 44 }}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => { setPage(1); setSearch(searchInput.trim()); }}
                style={{ justifyContent: "center", paddingHorizontal: 14, borderRadius: 8, backgroundColor: colors.accent }}
              >
                <Text style={{ color: colors.background, fontWeight: "700" }}>Search</Text>
              </Pressable>
            </View>
            {error ? <Text accessibilityRole="alert" style={{ color: "#ff9d90", marginTop: 14 }}>{error}</Text> : null}
            {loading ? <Text style={{ color: colors.muted, marginTop: 20 }}>Loading users…</Text> : null}
            {result?.data.map((user) => (
              <View key={user.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontSize: 13, fontWeight: "700" }}>{user.profile?.displayName || user.username}</Text>
                  <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{user.email}</Text>
                  <Text style={{ color: colors.subtle, fontSize: 10, marginTop: 3 }}>{user.status} · {user.role}</Text>
                </View>
                {user.role === "READER" || user.role === "AUTHOR" ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={busyUserId !== null}
                    onPress={() => void changeRole(user)}
                    style={{ paddingVertical: 9, paddingHorizontal: 10, borderRadius: 7, backgroundColor: user.role === "READER" ? colors.accent : colors.panel, opacity: busyUserId !== null ? 0.6 : 1 }}
                  >
                    <Text style={{ color: user.role === "READER" ? colors.background : colors.text, fontSize: 11, fontWeight: "700" }}>
                      {busyUserId === user.id ? "Saving…" : user.role === "READER" ? "Promote" : "Revoke"}
                    </Text>
                  </Pressable>
                ) : <Ionicons name="lock-closed-outline" size={18} color={colors.subtle} />}
              </View>
            ))}
            {!loading && result?.data.length === 0 ? <Text style={{ color: colors.muted, marginTop: 20 }}>No users found.</Text> : null}
            {result ? (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 16 }}>
                <Text style={{ color: colors.muted, fontSize: 11 }}>{result.meta.total} users · Page {page} of {Math.max(result.meta.totalPages, 1)}</Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Pressable disabled={page <= 1} onPress={() => setPage((value) => value - 1)} style={{ padding: 8, opacity: page <= 1 ? 0.4 : 1 }}>
                    <Text style={{ color: colors.text }}>Previous</Text>
                  </Pressable>
                  <Pressable disabled={page >= result.meta.totalPages} onPress={() => setPage((value) => value + 1)} style={{ padding: 8, opacity: page >= result.meta.totalPages ? 0.4 : 1 }}>
                    <Text style={{ color: colors.text }}>Next</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </Page>
  );
}
