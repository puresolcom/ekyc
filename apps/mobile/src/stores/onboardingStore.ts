import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  OnboardingAddressSchema,
  OnboardingConsentsSchema,
  OnboardingDocumentSchema,
  OnboardingProfileSchema,
  OnboardingStepSchema,
  SubmitVerificationInputSchema,
  type OnboardingAddress,
  type OnboardingConsents,
  type OnboardingDocument,
  type OnboardingDraftUpdate,
  type OnboardingProfile,
  type OnboardingStep,
} from "@ekyc/contracts";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ZodIssue } from "zod";

const formatIssues = (issues: readonly ZodIssue[]): ReadonlyArray<string> =>
  issues.map((issue) => {
    const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
    return `${path}${issue.message}`;
  });

const validateStepDraft = (step: OnboardingStep, draft: OnboardingDraftUpdate): ReadonlyArray<string> => {
  if (step === OnboardingStepSchema.enum.PROFILE) {
    const parsed = OnboardingProfileSchema.safeParse(draft.profile);
    return parsed.success ? [] : formatIssues(parsed.error.issues);
  }

  if (step === OnboardingStepSchema.enum.DOCUMENT) {
    const parsed = OnboardingDocumentSchema.safeParse(draft.document);
    return parsed.success ? [] : formatIssues(parsed.error.issues);
  }

  if (step === OnboardingStepSchema.enum.ADDRESS) {
    const parsed = OnboardingAddressSchema.safeParse(draft.address);
    return parsed.success ? [] : formatIssues(parsed.error.issues);
  }

  if (step === OnboardingStepSchema.enum.CONSENTS) {
    const parsed = OnboardingConsentsSchema.safeParse(draft.consents);
    return parsed.success ? [] : formatIssues(parsed.error.issues);
  }

  if (step === OnboardingStepSchema.enum.REVIEW) {
    const parsed = SubmitVerificationInputSchema.safeParse(draft);
    return parsed.success ? [] : formatIssues(parsed.error.issues);
  }

  return [];
};

type OnboardingState = Readonly<{
  step: OnboardingStep;
  draft: OnboardingDraftUpdate;
  validationErrors: ReadonlyArray<string>;
  setStep: (step: OnboardingStep) => void;
  setProfile: (profile: Partial<OnboardingProfile>) => void;
  setDocument: (document: Partial<OnboardingDocument>) => void;
  setAddress: (address: Partial<OnboardingAddress>) => void;
  setConsents: (consents: Partial<OnboardingConsents>) => void;
  validateCurrentStep: () => boolean;
  clearValidationErrors: () => void;
  clearAfterSuccessfulSubmit: () => void;
}>;

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      step: OnboardingStepSchema.enum.PROFILE,
      draft: {},
      validationErrors: [],
      setStep: (step) => {
        set(() => ({ step, validationErrors: [] }));
      },
      setProfile: (profile) => {
        set((state) => ({
          draft: {
            ...state.draft,
            profile: {
              ...(state.draft.profile ?? {}),
              ...profile,
            },
          },
          validationErrors: [],
        }));
      },
      setDocument: (document) => {
        set((state) => ({
          draft: {
            ...state.draft,
            document: {
              ...(state.draft.document ?? {}),
              ...document,
            },
          },
          validationErrors: [],
        }));
      },
      setAddress: (address) => {
        set((state) => ({
          draft: {
            ...state.draft,
            address: {
              ...(state.draft.address ?? {}),
              ...address,
            },
          },
          validationErrors: [],
        }));
      },
      setConsents: (consents) => {
        set((state) => ({
          draft: {
            ...state.draft,
            consents: {
              ...(state.draft.consents ?? {}),
              ...consents,
            },
          },
          validationErrors: [],
        }));
      },
      validateCurrentStep: () => {
        let isValid = false;

        set((state) => {
          const errors = validateStepDraft(state.step, state.draft);
          isValid = errors.length === 0;
          return {
            validationErrors: errors,
          };
        });

        return isValid;
      },
      clearValidationErrors: () => {
        set(() => ({ validationErrors: [] }));
      },
      clearAfterSuccessfulSubmit: () => {
        set(() => ({
          step: OnboardingStepSchema.enum.PROFILE,
          draft: {},
          validationErrors: [],
        }));
      },
    }),
    {
      name: "@ekyc/mobile/onboarding",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        step: state.step,
        draft: state.draft,
      }),
    },
  ),
);
