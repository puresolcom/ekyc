import { z } from "zod";

export const IsoDateTimeSchema = z.iso.datetime({ offset: true });
export const IsoDateSchema = z.iso.date();
export const ApiBaseUrl = "http://localhost:3000" as const;

export const UserIdSchema = z.string().regex(/^USR-\d+$/);

export const UserSchema = z
  .object({
    id: UserIdSchema,
    email: z.string().email(),
    fullName: z.string().trim().min(1),
  })
  .readonly();

export const SessionSchema = z
  .object({
    accessToken: z.string().min(1),
    refreshToken: z.string().min(1),
    expiresAt: IsoDateTimeSchema,
  })
  .readonly();

export const VerificationStateSchema = z.enum([
  "NOT_STARTED",
  "IN_PROGRESS",
  "APPROVED",
  "REJECTED",
  "MANUAL_REVIEW",
]);

export const VerificationStatusSchema = z
  .object({
    status: VerificationStateSchema,
    updatedAt: IsoDateTimeSchema,
    details: z
      .object({
        reasons: z.array(z.string()).readonly(),
      })
      .readonly(),
  })
  .readonly();

export const OnboardingProfileSchema = z
  .object({
    fullName: z.string().trim().min(1),
    dateOfBirth: IsoDateSchema,
    nationality: z.string().trim().length(2),
  })
  .readonly();

export const OnboardingDocumentTypeSchema = z.enum([
  "PASSPORT",
  "NATIONAL_ID",
  "DRIVERS_LICENSE",
]);

export const OnboardingDocumentSchema = z
  .object({
    documentType: OnboardingDocumentTypeSchema,
    documentNumber: z.string().trim().min(1),
  })
  .readonly();

export const OnboardingAddressSchema = z
  .object({
    addressLine1: z.string().trim().min(1),
    city: z.string().trim().min(1),
    country: z.string().trim().length(2),
  })
  .readonly();

export const OnboardingConsentsSchema = z
  .object({
    termsAccepted: z.boolean(),
  })
  .readonly();

export const OnboardingDraftSchema = z
  .object({
    profile: OnboardingProfileSchema,
    document: OnboardingDocumentSchema,
    address: OnboardingAddressSchema,
    consents: OnboardingConsentsSchema,
  })
  .readonly();

export const LoginInputSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(1),
  })
  .readonly();

export const RefreshInputSchema = z
  .object({
    refreshToken: z.string().min(1),
  })
  .readonly();

export const SubmitVerificationInputSchema = OnboardingDraftSchema;

export const ApiErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "BAD_REQUEST",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "UNPROCESSABLE_CONTENT",
  "TOO_MANY_REQUESTS",
  "INTERNAL_ERROR",
  "BAD_GATEWAY",
  "SERVICE_UNAVAILABLE",
  "GATEWAY_TIMEOUT",
]);

export const ApiErrorSchema = z
  .object({
    error: z
      .object({
        code: ApiErrorCodeSchema,
        message: z.string().min(1),
        requestId: z.string().min(1).optional(),
        details: z.record(z.string(), z.unknown()).optional(),
      })
      .readonly(),
  })
  .readonly();

export type User = z.infer<typeof UserSchema>;
export type Session = z.infer<typeof SessionSchema>;
export type OnboardingDraft = z.infer<typeof OnboardingDraftSchema>;
export type OnboardingProfile = z.infer<typeof OnboardingProfileSchema>;
export type OnboardingDocument = z.infer<typeof OnboardingDocumentSchema>;
export type OnboardingAddress = z.infer<typeof OnboardingAddressSchema>;
export type OnboardingConsents = z.infer<typeof OnboardingConsentsSchema>;
export type LoginInput = z.infer<typeof LoginInputSchema>;
export type RefreshInput = z.infer<typeof RefreshInputSchema>;
export type SubmitVerificationInput = z.infer<typeof SubmitVerificationInputSchema>;
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;
export type VerificationState = z.infer<typeof VerificationStateSchema>;
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;
