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

export const OnboardingStepSchema = z.enum([
  "PROFILE",
  "DOCUMENT",
  "ADDRESS",
  "CONSENTS",
  "REVIEW",
]);

export const OnboardingDraftUpdateSchema = z
  .object({
    profile: z
      .object({
        fullName: z.string().trim().min(1).optional(),
        dateOfBirth: IsoDateSchema.optional(),
        nationality: z.string().trim().length(2).optional(),
      })
      .readonly()
      .optional(),
    document: z
      .object({
        documentType: OnboardingDocumentTypeSchema.optional(),
        documentNumber: z.string().trim().min(1).optional(),
      })
      .readonly()
      .optional(),
    address: z
      .object({
        addressLine1: z.string().trim().min(1).optional(),
        city: z.string().trim().min(1).optional(),
        country: z.string().trim().length(2).optional(),
      })
      .readonly()
      .optional(),
    consents: z
      .object({
        termsAccepted: z.boolean().optional(),
      })
      .readonly()
      .optional(),
  })
  .readonly();

export const OnboardingStateSchema = z
  .object({
    step: OnboardingStepSchema,
    draft: OnboardingDraftUpdateSchema,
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

export const SubmitVerificationResponseSchema = z
  .object({
    submissionId: z.string().min(1),
    draft: OnboardingDraftSchema,
    verification: VerificationStatusSchema,
  })
  .readonly();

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
export type OnboardingStep = z.infer<typeof OnboardingStepSchema>;
export type OnboardingDraftUpdate = z.infer<typeof OnboardingDraftUpdateSchema>;
export type OnboardingState = z.infer<typeof OnboardingStateSchema>;
export type OnboardingProfile = z.infer<typeof OnboardingProfileSchema>;
export type OnboardingDocument = z.infer<typeof OnboardingDocumentSchema>;
export type OnboardingAddress = z.infer<typeof OnboardingAddressSchema>;
export type OnboardingConsents = z.infer<typeof OnboardingConsentsSchema>;
export type LoginInput = z.infer<typeof LoginInputSchema>;
export type RefreshInput = z.infer<typeof RefreshInputSchema>;
export type SubmitVerificationInput = z.infer<typeof SubmitVerificationInputSchema>;
export type SubmitVerificationResponse = z.infer<typeof SubmitVerificationResponseSchema>;
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;
export type VerificationState = z.infer<typeof VerificationStateSchema>;
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;
