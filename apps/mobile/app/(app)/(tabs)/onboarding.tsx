import { OnboardingStepSchema, type OnboardingStep } from "@ekyc/contracts";
import { useTheme } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useStatus } from "../../../src/hooks/apiHooks";
import { parseApiError } from "../../../src/lib/apiError";
import { useAuthStore } from "../../../src/stores/authStore";
import { useOnboardingStore } from "../../../src/stores/onboardingStore";
import { useVerificationStore } from "../../../src/stores/verificationStore";

const orderedSteps = OnboardingStepSchema.options;

const getStepIndex = (step: OnboardingStep): number => orderedSteps.indexOf(step);

export default function OnboardingScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const session = useAuthStore((state) => state.session);
  const { data, isPending, isError, error, refetch } = useStatus(session?.accessToken ?? null);

  const step = useOnboardingStore((state) => state.step);
  const draft = useOnboardingStore((state) => state.draft);
  const setStep = useOnboardingStore((state) => state.setStep);
  const setProfile = useOnboardingStore((state) => state.setProfile);
  const setDocument = useOnboardingStore((state) => state.setDocument);
  const setAddress = useOnboardingStore((state) => state.setAddress);
  const setConsents = useOnboardingStore((state) => state.setConsents);
  const validationErrors = useOnboardingStore((state) => state.validationErrors);
  const validateCurrentStep = useOnboardingStore((state) => state.validateCurrentStep);

  const clearSubmissionResult = useVerificationStore((state) => state.clearSubmissionResult);

  const currentIndex = getStepIndex(step);
  const verificationStatus = data?.verification.status ?? "NOT_STARTED";
  const isSubmitted = verificationStatus !== "NOT_STARTED";
  const isReadOnly = isSubmitted || isPending;
  const apiError = isError ? parseApiError(error) : null;

  const applyDraftChange = (updater: () => void) => {
    clearSubmissionResult();
    updater();
  };

  const goNext = () => {
    const isValid = validateCurrentStep();
    if (!isValid) {
      return;
    }

    if (currentIndex < orderedSteps.length - 1) {
      applyDraftChange(() => setStep(orderedSteps[currentIndex + 1]));
    }
  };

  const goBack = () => {
    if (currentIndex > 0) {
      applyDraftChange(() => setStep(orderedSteps[currentIndex - 1]));
    }
  };

  const goReviewScreen = () => {
    const isValid = validateCurrentStep();
    if (!isValid) {
      return;
    }

    applyDraftChange(() => setStep(OnboardingStepSchema.enum.REVIEW));
    router.push("/(app)/review");
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.contentContainer}>
      <Text style={[styles.title, { color: colors.text }]}>Onboarding</Text>
      <Text style={{ color: colors.text }}>Verification: {verificationStatus}</Text>

      {isPending ? <Text style={{ color: colors.text }}>Loading verification status...</Text> : null}
      {apiError ? (
        <View style={styles.section}>
          <Text style={styles.error}>{apiError.error.message}</Text>
          <Pressable style={styles.secondaryButton} onPress={() => void refetch()}>
            <Text style={styles.secondaryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {isSubmitted ? (
        <View style={[styles.section, styles.previewCard]}>
          <Text style={{ color: colors.text, fontWeight: "700" }}>
            Onboarding is now in preview mode because verification is already submitted.
          </Text>
        </View>
      ) : null}

      {validationErrors.length > 0 ? (
        <View style={styles.section}>
          {validationErrors.map((item) => (
            <Text key={item} style={styles.error}>
              {item}
            </Text>
          ))}
        </View>
      ) : null}

      <Text style={{ color: colors.text }}>Step {currentIndex + 1} / {orderedSteps.length}: {step}</Text>

      <View style={styles.rowWrap}>
        {orderedSteps.map((item) => (
          <Pressable
            key={item}
            style={item === step ? styles.chipActive : [styles.chip, { borderColor: colors.border, backgroundColor: colors.card }]}
            onPress={() => applyDraftChange(() => setStep(item))}
            disabled={isReadOnly}
          >
            <Text style={item === step ? styles.chipTextActive : [styles.chipText, { color: colors.text }]}>{item}</Text>
          </Pressable>
        ))}
      </View>

      {step === "PROFILE" ? (
        <View style={styles.section}>
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
            value={draft.profile?.fullName ?? ""}
            placeholder="Full name"
            placeholderTextColor={colors.border}
            editable={!isReadOnly}
            onChangeText={(value) => applyDraftChange(() => setProfile({ fullName: value }))}
          />
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
            value={draft.profile?.dateOfBirth ?? ""}
            placeholder="Date of birth (YYYY-MM-DD)"
            placeholderTextColor={colors.border}
            editable={!isReadOnly}
            onChangeText={(value) => applyDraftChange(() => setProfile({ dateOfBirth: value }))}
          />
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
            value={draft.profile?.nationality ?? ""}
            placeholder="Nationality (2 letters)"
            autoCapitalize="characters"
            placeholderTextColor={colors.border}
            editable={!isReadOnly}
            onChangeText={(value) => applyDraftChange(() => setProfile({ nationality: value.toUpperCase() }))}
          />
        </View>
      ) : null}

      {step === "DOCUMENT" ? (
        <View style={styles.section}>
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
            value={draft.document?.documentType ?? ""}
            placeholder="Document type: PASSPORT | NATIONAL_ID | DRIVERS_LICENSE"
            placeholderTextColor={colors.border}
            autoCapitalize="characters"
            editable={!isReadOnly}
            onChangeText={(value) =>
              applyDraftChange(() =>
                setDocument({ documentType: value.toUpperCase() as "PASSPORT" | "NATIONAL_ID" | "DRIVERS_LICENSE" }),
              )
            }
          />
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
            value={draft.document?.documentNumber ?? ""}
            placeholder="Document number"
            placeholderTextColor={colors.border}
            editable={!isReadOnly}
            onChangeText={(value) => applyDraftChange(() => setDocument({ documentNumber: value }))}
          />
        </View>
      ) : null}

      {step === "ADDRESS" ? (
        <View style={styles.section}>
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
            value={draft.address?.addressLine1 ?? ""}
            placeholder="Address line 1"
            placeholderTextColor={colors.border}
            editable={!isReadOnly}
            onChangeText={(value) => applyDraftChange(() => setAddress({ addressLine1: value }))}
          />
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
            value={draft.address?.city ?? ""}
            placeholder="City"
            placeholderTextColor={colors.border}
            editable={!isReadOnly}
            onChangeText={(value) => applyDraftChange(() => setAddress({ city: value }))}
          />
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
            value={draft.address?.country ?? ""}
            placeholder="Country (2 letters)"
            placeholderTextColor={colors.border}
            autoCapitalize="characters"
            editable={!isReadOnly}
            onChangeText={(value) => applyDraftChange(() => setAddress({ country: value.toUpperCase() }))}
          />
        </View>
      ) : null}

      {step === "CONSENTS" ? (
        <View style={[styles.section, styles.switchRow]}>
          <Text style={{ color: colors.text }}>Accept terms</Text>
          <Switch
            value={Boolean(draft.consents?.termsAccepted)}
            onValueChange={(value) => applyDraftChange(() => setConsents({ termsAccepted: value }))}
            disabled={isReadOnly}
          />
        </View>
      ) : null}

      {step === "REVIEW" ? (
        <Pressable style={[styles.primaryButton, isReadOnly ? styles.disabled : null]} onPress={goReviewScreen} disabled={isReadOnly}>
          <Text style={styles.primaryButtonText}>Open Review Screen</Text>
        </Pressable>
      ) : null}

      <View style={styles.actionsRow}>
        <Pressable
          style={[styles.secondaryButton, currentIndex === 0 || isReadOnly ? styles.disabled : null]}
          onPress={goBack}
          disabled={currentIndex === 0 || isReadOnly}
        >
          <Text style={styles.secondaryButtonText}>Back</Text>
        </Pressable>

        {step !== "REVIEW" ? (
          <Pressable style={[styles.primaryButton, isReadOnly ? styles.disabled : null]} onPress={goNext} disabled={isReadOnly}>
            <Text style={styles.primaryButtonText}>{currentIndex === orderedSteps.length - 2 ? "Review" : "Next"}</Text>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
  },
  rowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActive: {
    borderWidth: 1,
    borderColor: "#1f6feb",
    backgroundColor: "#1f6feb",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
  },
  chipTextActive: {
    color: "white",
    fontSize: 12,
  },
  section: {
    gap: 8,
  },
  previewCard: {
    borderWidth: 1,
    borderColor: "#1f6feb",
    borderRadius: 8,
    padding: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  actionsRow: {
    marginTop: 8,
    flexDirection: "row",
    gap: 8,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: "#1f6feb",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "white",
    fontWeight: "700",
  },
  secondaryButton: {
    flex: 1,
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
    opacity: 0.5,
  },
  error: {
    color: "#b00020",
  },
});
