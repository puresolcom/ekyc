import { useTheme } from "@react-navigation/native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAuthStore } from "../../../src/stores/authStore";
import { parseApiError } from "../../../src/lib/apiError";
import { useStatus } from "../../../src/hooks/apiHooks";

const statusDescriptions: Record<string, string> = {
  NOT_STARTED: "Onboarding not submitted yet.",
  IN_PROGRESS: "Your verification is being processed.",
  APPROVED: "Your verification is approved.",
  REJECTED: "Your verification was rejected.",
  MANUAL_REVIEW: "Your verification is under manual review.",
};

export default function HomeTabScreen() {
  const { colors } = useTheme();
  const session = useAuthStore((state) => state.session);
  const user = useAuthStore((state) => state.user);
  const { data, isPending, isRefetching, isError, error, refetch } = useStatus(session?.accessToken ?? null);

  const status = data?.verification.status ?? "NOT_STARTED";
  const apiError = isError ? parseApiError(error) : null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Home</Text>
      <Text style={{ color: colors.text, fontWeight: "700" }}>{user?.fullName ?? "Unknown user"}</Text>
      <Text style={{ color: colors.text }}>{user?.email ?? ""}</Text>

      <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Verification Status</Text>
        {isPending ? <Text style={{ color: colors.text }}>Loading status...</Text> : null}
        {!isPending ? <Text style={{ color: colors.text }}>{status}</Text> : null}
        {!isPending ? <Text style={{ color: colors.text }}>{statusDescriptions[status] ?? "Unknown status."}</Text> : null}
        {isRefetching ? <Text style={{ color: colors.text }}>Refreshing...</Text> : null}
        {apiError ? <Text style={styles.error}>{apiError.error.message}</Text> : null}
        <Pressable style={styles.button} onPress={() => void refetch()}>
          <Text style={styles.buttonText}>Refresh Status</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginTop: 8,
  },
  sectionTitle: {
    fontWeight: "700",
  },
  button: {
    backgroundColor: "#1f6feb",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontWeight: "700",
  },
  error: {
    color: "#b00020",
  },
});
