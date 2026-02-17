import {
  LoginInputSchema,
  RefreshInputSchema,
  SessionSchema,
  SubmitVerificationInputSchema,
  SubmitVerificationResponseSchema,
  UserSchema,
  VerificationStatusSchema,
  type ApiError,
  type LoginInput,
  type OnboardingDraft,
  type RefreshInput,
  type Session,
  type SubmitVerificationResponse,
  type User,
  type VerificationStatus,
} from "@ekyc/contracts";
import type { AxiosRequestConfig } from "axios";
import { z } from "zod";
import { parseApiError } from "./apiError";
import { httpClient } from "./httpClient";

const LoginResponseSchema = z.object({
  user: UserSchema,
  session: SessionSchema,
});

const RefreshResponseSchema = z.object({
  session: SessionSchema,
});

const MeResponseSchema = z.object({
  user: UserSchema,
});

const VerificationStatusResponseSchema = z.object({
  verification: VerificationStatusSchema,
});

type ApiResult<T> = Readonly<{ ok: true; data: T }> | Readonly<{ ok: false; error: ApiError }>;

const requestParsed = async <T>(config: AxiosRequestConfig, schema: z.ZodType<T>): Promise<T> => {
  const response = await httpClient.request<unknown>(config);
  return schema.parse(response.data);
};

const safeRequest = async <T>(run: () => Promise<T>): Promise<ApiResult<T>> => {
  try {
    const data = await run();
    return {
      ok: true,
      data,
    };
  } catch (error) {
    return {
      ok: false,
      error: parseApiError(error),
    };
  }
};

export const login = async (input: LoginInput): Promise<Readonly<{ user: User; session: Session }>> => {
  const parsedInput = LoginInputSchema.parse(input);
  return requestParsed(
    {
      url: "/v1/auth/login",
      method: "POST",
      data: parsedInput,
    },
    LoginResponseSchema,
  );
};

export const refresh = async (input: RefreshInput): Promise<Readonly<{ session: Session }>> => {
  const parsedInput = RefreshInputSchema.parse(input);
  return requestParsed(
    {
      url: "/v1/auth/refresh",
      method: "POST",
      data: parsedInput,
    },
    RefreshResponseSchema,
  );
};

export const me = async (accessToken: string): Promise<Readonly<{ user: User }>> =>
  requestParsed(
    {
      url: "/v1/user/me",
      method: "GET",
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    },
    MeResponseSchema,
  );

export const submitVerification = async (
  accessToken: string,
  idempotencyKey: string,
  draft: OnboardingDraft,
): Promise<SubmitVerificationResponse> => {
  const parsedDraft = SubmitVerificationInputSchema.parse(draft);
  return requestParsed(
    {
      url: "/v1/verification/submit",
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "Idempotency-Key": idempotencyKey,
      },
      data: parsedDraft,
    },
    SubmitVerificationResponseSchema,
  );
};

export const verificationStatus = async (
  accessToken: string,
): Promise<Readonly<{ verification: VerificationStatus }>> =>
  requestParsed(
    {
      url: "/v1/verification/status",
      method: "GET",
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    },
    VerificationStatusResponseSchema,
  );

export const loginRequest = async (
  input: LoginInput,
): Promise<ApiResult<Readonly<{ user: User; session: Session }>>> => safeRequest(() => login(input));

export const refreshRequest = async (
  input: RefreshInput,
): Promise<ApiResult<Readonly<{ session: Session }>>> => safeRequest(() => refresh(input));

export const meRequest = async (accessToken: string): Promise<ApiResult<Readonly<{ user: User }>>> =>
  safeRequest(() => me(accessToken));

export const submitVerificationRequest = async (
  accessToken: string,
  idempotencyKey: string,
  draft: OnboardingDraft,
): Promise<ApiResult<SubmitVerificationResponse>> =>
  safeRequest(() => submitVerification(accessToken, idempotencyKey, draft));

export const verificationStatusRequest = async (
  accessToken: string,
): Promise<ApiResult<Readonly<{ verification: VerificationStatus }>>> =>
  safeRequest(() => verificationStatus(accessToken));
