import {
  type LoginInput,
  type OnboardingDraft,
  type SubmitVerificationResponse,
  type VerificationStatus,
} from "@ekyc/contracts";
import { useMutation, useQuery } from "@tanstack/react-query";
import { me, login, submitVerification, verificationStatus } from "../lib/api";
import { parseApiError } from "../lib/apiError";

const createIdempotencyKey = (): string => `mobile-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const useLogin = () =>
  useMutation({
    mutationFn: async (input: LoginInput) => {
      try {
        return await login(input);
      } catch (error) {
        throw parseApiError(error);
      }
    },
  });

export const useMe = (accessToken: string | null) =>
  useQuery({
    queryKey: ["me", accessToken],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      if (!accessToken) {
        throw parseApiError(null);
      }

      try {
        return await me(accessToken);
      } catch (error) {
        throw parseApiError(error);
      }
    },
  });

export const useStatus = (accessToken: string | null) =>
  useQuery<Readonly<{ verification: VerificationStatus }>>({
    queryKey: ["verification-status", accessToken],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      if (!accessToken) {
        throw parseApiError(null);
      }

      try {
        return await verificationStatus(accessToken);
      } catch (error) {
        throw parseApiError(error);
      }
    },
  });

type SubmitInput = Readonly<{
  accessToken: string;
  draft: OnboardingDraft;
  idempotencyKey?: string;
}>;

export const useSubmit = () =>
  useMutation<SubmitVerificationResponse, unknown, SubmitInput>({
    mutationFn: async ({ accessToken, draft, idempotencyKey }) => {
      try {
        return await submitVerification(accessToken, idempotencyKey ?? createIdempotencyKey(), draft);
      } catch (error) {
        throw parseApiError(error);
      }
    },
  });
