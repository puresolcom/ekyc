import { useTheme } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAuthStore } from "../../src/stores/authStore";
import { useOnboardingStore } from "../../src/stores/onboardingStore";
import { useVerificationStore } from "../../src/stores/verificationStore";

export default function ReviewScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const session = useAuthStore((state) => state.session);
  const draft = useOnboardingStore((state) => state.draft);

  const submitDraft = useVerificationStore((state) => state.submitDraft);
  const submitStatus = useVerificationStore((state) => state.submitStatus);
  const status = useVerificationStore((state) => state.status);
  const submissionId = useVerificationStore((state) => state.submissionId);
  const errorMessage = useVerificationStore((state) => state.errorMessage);
  const clearError = useVerificationStore((state) => state.clearError);

  const onSubmit = async () => {
    if (!session) {
      return;
    }

    const ok = await submitDraft(session.accessToken, draft);
    if (ok) {
      router.replace("/(app)/(tabs)");
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.contentContainer}>
      <Text style={[styles.title, { color: colors.text }]}>Review</Text>

      <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Profile</Text>
        <Text style={{ color: colors.text }}>Name: {draft.profile?.fullName ?? "-"}</Text>
        <Text style={{ color: colors.text }}>DOB: {draft.profile?.dateOfBirth ?? "-"}</Text>
        <Text style={{ color: colors.text }}>Nationality: {draft.profile?.nationality ?? "-"}</Text>
      </View>

      <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Document</Text>
        <Text style={{ color: colors.text }}>Type: {draft.document?.documentType ?? "-"}</Text>
        <Text style={{ color: colors.text }}>Number: {draft.document?.documentNumber ?? "-"}</Text>
      </View>

      <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Address</Text>
        <Text style={{ color: colors.text }}>Line 1: {draft.address?.addressLine1 ?? "-"}</Text>
        <Text style={{ color: colors.text }}>City: {draft.address?.city ?? "-"}</Text>
        <Text style={{ color: colors.text }}>Country: {draft.address?.country ?? "-"}</Text>
      </View>

      <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Consent</Text>
        <Text style={{ color: colors.text }}>{draft.consents?.termsAccepted ? "Accepted" : "Not accepted"}</Text>
      </View>

      {submitStatus === "submitting" ? <Text style={{ color: colors.text }}>Submitting...</Text> : null}
      {submitStatus === "success" && submissionId ? (
        <Text style={styles.success}>Submitted: {submissionId} ({status?.status ?? "IN_PROGRESS"})</Text>
      ) : null}
      {submitStatus === "error" && errorMessage ? (
        <Pressable onPress={clearError}>
          <Text style={styles.error}>{errorMessage}</Text>
        </Pressable>
      ) : null}

      <Pressable style={[styles.button, submitStatus === "submitting" ? styles.disabled : null]} onPress={() => void onSubmit()} disabled={submitStatus === "submitting"}>
        <Text style={styles.buttonText}>Submit</Text>
      </Pressable>
      <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
        <Text style={styles.secondaryButtonText}>Back to Onboarding</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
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
    gap: 4,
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
  secondaryButton: {
    backgroundColor: "#6b7280",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: "white",
    fontWeight: "700",
  },
  disabled: {
    opacity: 0.65,
  },
  error: {
    color: "#b00020",
  },
  success: {
    color: "#0a7f2e",
  },
});
