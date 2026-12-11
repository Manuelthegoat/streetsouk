import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "@/context/auth-context";
import { C, F } from "@/components/street-souk-ui";
import { deleteAccount as performAccountDeletion } from "@/lib/delete-account";

export default function DeleteAccountScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);

  async function confirmDeletion() {
    if (!user || confirmation !== "DELETE" || busy) return;
    setBusy(true);
    setError(null);
    try {
      await performAccountDeletion();
      setDeleted(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => (deleted ? router.replace("/(tabs)") : router.back())}
          style={s.back}
        >
          <Ionicons name={deleted ? "checkmark" : "arrow-back"} size={22} color={C.paper} />
        </Pressable>
        <Text style={s.headerTitle}>ACCOUNT</Text>
        <View style={s.headerSpacer} />
      </View>
      <ScrollView contentContainerStyle={s.content}>
        {deleted ? (
          <>
            <Text style={s.kicker}>REQUEST COMPLETE</Text>
            <Text style={s.title}>ACCOUNT DELETED.</Text>
            <Text style={s.copy}>
              Your Street Souk account and associated app data have been deleted. You are signed out.
            </Text>
            <Pressable accessibilityRole="button" onPress={() => router.replace("/(tabs)")} style={s.button}>
              <Text style={s.buttonText}>RETURN TO STREET SOUK</Text>
              <Ionicons name="arrow-forward" size={19} color={C.ink} />
            </Pressable>
          </>
        ) : !user ? (
          <>
            <Text style={s.kicker}>ACCOUNT PRIVACY</Text>
            <Text style={s.title}>SIGN IN TO DELETE.</Text>
            <Text style={s.copy}>Sign in to the account you want to delete, then return to this page.</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push("/sign-in")} style={s.button}>
              <Text style={s.buttonText}>SIGN IN</Text>
              <Ionicons name="arrow-forward" size={19} color={C.ink} />
            </Pressable>
          </>
        ) : (
          <>
            <Text style={s.kicker}>THIS ACTION CANNOT BE UNDONE</Text>
            <Text style={s.title}>DELETE YOUR ACCOUNT?</Text>
            <Text style={s.copy}>
              This permanently deletes your Street Souk account, profile, saved items, favorites, and registered push tokens. You will be signed out.
            </Text>
            <Text style={s.note}>
              Ticket purchases made through Jetron are managed by the ticket provider. Deleting your Street Souk account does not cancel or refund tickets, and the provider may retain order records as required to provide ticketing services or meet legal obligations.
            </Text>
            <Text style={s.label}>TYPE DELETE TO CONFIRM</Text>
            <TextInput
              accessibilityLabel="Type DELETE to confirm account deletion"
              autoCapitalize="characters"
              autoCorrect={false}
              value={confirmation}
              onChangeText={setConfirmation}
              placeholder="DELETE"
              placeholderTextColor={C.muted}
              style={s.input}
            />
            {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
            <Pressable
              accessibilityRole="button"
              onPress={confirmDeletion}
              disabled={confirmation !== "DELETE" || busy}
              style={[s.deleteButton, (confirmation !== "DELETE" || busy) && s.disabled]}
            >
              {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={s.deleteButtonText}>PERMANENTLY DELETE ACCOUNT</Text>}
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: {
    height: 72,
    borderBottomWidth: 2,
    borderBottomColor: C.line,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  back: { width: 40, height: 40, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: C.neon, fontFamily: F.display, fontSize: 22 },
  headerSpacer: { width: 40 },
  content: { padding: 24, paddingBottom: 48 },
  kicker: { color: C.muted, fontFamily: F.mono, fontSize: 10 },
  title: { color: C.neon, fontFamily: F.display, fontSize: 38, lineHeight: 42, marginTop: 8 },
  copy: { color: C.paper, fontFamily: F.body, fontSize: 16, lineHeight: 23, marginTop: 18 },
  note: { color: C.muted, fontFamily: F.body, fontSize: 14, lineHeight: 20, marginTop: 16 },
  label: { color: C.neon, fontFamily: F.mono, fontSize: 10, marginTop: 30, marginBottom: 8 },
  input: { height: 56, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel, color: C.paper, fontFamily: F.mono, fontSize: 16, paddingHorizontal: 15 },
  error: { color: "#FF6B6B", fontFamily: F.mono, fontSize: 11, lineHeight: 17, marginTop: 12 },
  deleteButton: { minHeight: 56, backgroundColor: "#B42318", marginTop: 22, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  deleteButtonText: { color: "#FFFFFF", fontFamily: F.display, fontSize: 16, textAlign: "center" },
  disabled: { opacity: 0.45 },
  button: { height: 58, backgroundColor: C.neon, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 24 },
  buttonText: { color: C.ink, fontFamily: F.display, fontSize: 17 },
});
