import {
  SubmitVerificationInputSchema,
  type OnboardingDraftUpdate,
  type VerificationStatus,
} from "@ekyc/contracts";
import { create } from "zustand";
import { submitVerificationRequest } from "../lib/api";
import { useOnboardingStore } from "./onboardingStore";

const createIdempotencyKey = (): string => `mobile-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

type VerificationState = Readonly<{
  status: VerificationStatus | null;
  submissionId: string | null;
  submitStatus: "idle" | "submitting" | "success" | "error";
  isSubmitting: boolean;
  errorMessage: string | null;
  idempotencyKey: string | null;
  submitDraft: (accessToken: string, draft: OnboardingDraftUpdate) => Promise<boolean>;
  clearSubmissionResult: () => void;
  clearError: () => void;
}>;

export const useVerificationStore = create<VerificationState>()((set, get) => ({
  status: null,
  submissionId: null,
  submitStatus: "idle",
  isSubmitting: false,
  errorMessage: null,
  idempotencyKey: null,
  submitDraft: async (accessToken, draft) => {
    const parsedDraft = SubmitVerificationInputSchema.safeParse(draft);
    if (!parsedDraft.success) {
      set(() => ({
        submitStatus: "error",
        errorMessage: "Please complete all onboarding fields before submitting.",
      }));
      return false;
    }

    const key = get().idempotencyKey ?? createIdempotencyKey();
    set(() => ({
      submitStatus: "submitting",
      isSubmitting: true,
      errorMessage: null,
      idempotencyKey: key,
    }));

    const result = await submitVerificationRequest(accessToken, key, parsedDraft.data);
    if (!result.ok) {
      set(() => ({
        submitStatus: "error",
        isSubmitting: false,
        errorMessage: result.error.error.message,
      }));
      return false;
    }

    useOnboardingStore.getState().clearAfterSuccessfulSubmit();
    set(() => ({
      status: result.data.verification,
      submissionId: result.data.submissionId,
      submitStatus: "success",
      isSubmitting: false,
      errorMessage: null,
      idempotencyKey: null,
    }));
    return true;
  },
  clearSubmissionResult: () => {
    set((state) => ({
      ...state,
      submissionId: null,
      submitStatus: "idle",
      errorMessage: null,
      idempotencyKey: null,
    }));
  },
  clearError: () => {
    set(() => ({
      errorMessage: null,
      submitStatus: "idle",
    }));
  },
}));
