import {
  LoginInputSchema,
  OnboardingDraftSchema,
  RefreshInputSchema,
  SessionSchema,
  VerificationStatusSchema,
  type LoginInput,
  type OnboardingDraft,
  type RefreshInput,
  type Session,
  type User,
  type VerificationStatus,
} from "@ekyc/contracts";
import { err, ok, type Result } from "./result.js";
import type { ServiceError } from "./error.js";
import type { ApiState, StoredSession, StoredUser, StoredSubmission } from "./store.js";

export type ServiceDeps = Readonly<{
  now: () => Date;
  createToken: () => string;
  createSubmissionId: () => string;
  verifyPassword: (plaintext: string, hash: string) => Promise<boolean>;
}>;

export type ServiceSuccess<T> = Readonly<{ state: ApiState; data: T }>;
export type ServiceResult<T> = Result<ServiceSuccess<T>, ServiceError>;

const toIso = (date: Date): string => date.toISOString();
const withMinutes = (date: Date, minutes: number): Date => new Date(date.getTime() + minutes * 60_000);

const unauthorized = (): ServiceError => ({
  status: 401,
  code: "UNAUTHORIZED",
  message: "Invalid credentials",
});

const tokenUnauthorized = (): ServiceError => ({
  status: 401,
  code: "UNAUTHORIZED",
  message: "Invalid or expired token",
});

const notFound = (message: string): ServiceError => ({
  status: 404,
  code: "NOT_FOUND",
  message,
});

const toPublicUser = (user: StoredUser): User => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
});

const createSession = (deps: ServiceDeps): Session =>
  SessionSchema.parse({
    accessToken: deps.createToken(),
    refreshToken: deps.createToken(),
    expiresAt: toIso(withMinutes(deps.now(), 15)),
  });

const isExpired = (session: Session, now: Date): boolean => new Date(session.expiresAt).getTime() <= now.getTime();

const getSessionByAccessToken = (
  state: ApiState,
  accessToken: string,
  now: Date,
): Result<StoredSession, ServiceError> => {
  const session = state.sessions.find((item) => item.accessToken === accessToken);
  if (!session) {
    return err(tokenUnauthorized());
  }

  if (isExpired(session, now)) {
    return err(tokenUnauthorized());
  }

  return ok(session);
};

export const login = async (
  state: ApiState,
  input: LoginInput,
  deps: ServiceDeps,
): Promise<ServiceResult<Readonly<{ user: User; session: Session }>>> => {
  const parsedInput = LoginInputSchema.parse(input);
  const user = state.users.find((item) => item.email.toLowerCase() === parsedInput.email.toLowerCase());
  if (!user) {
    return err(unauthorized());
  }

  const validPassword = await deps.verifyPassword(parsedInput.password, user.passwordHash);
  if (!validPassword) {
    return err(unauthorized());
  }

  const session = createSession(deps);
  const storedSession: StoredSession = { ...session, userId: user.id };

  const nextState: ApiState = {
    ...state,
    sessions: [...state.sessions.filter((item) => item.userId !== user.id), storedSession],
  };

  return ok({
    state: nextState,
    data: { user: toPublicUser(user), session },
  });
};

export const refresh = (
  state: ApiState,
  input: RefreshInput,
  deps: ServiceDeps,
): ServiceResult<Readonly<{ session: Session }>> => {
  const parsedInput = RefreshInputSchema.parse(input);
  const existing = state.sessions.find((item) => item.refreshToken === parsedInput.refreshToken);
  if (!existing) {
    return err(tokenUnauthorized());
  }

  if (isExpired(existing, deps.now())) {
    return err(tokenUnauthorized());
  }

  const session = createSession(deps);
  const replacement: StoredSession = { ...session, userId: existing.userId };
  const nextState: ApiState = {
    ...state,
    sessions: state.sessions.map((item) =>
      item.refreshToken === parsedInput.refreshToken ? replacement : item,
    ),
  };

  return ok({ state: nextState, data: { session } });
};

export const me = (
  state: ApiState,
  accessToken: string,
  deps: ServiceDeps,
): ServiceResult<Readonly<{ user: User }>> => {
  const sessionResult = getSessionByAccessToken(state, accessToken, deps.now());
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const user = state.users.find((item) => item.id === sessionResult.value.userId);
  if (!user) {
    return err(notFound("User not found"));
  }

  return ok({ state, data: { user: toPublicUser(user) } });
};

export const submitVerification = (
  state: ApiState,
  accessToken: string,
  idempotencyKey: string,
  draft: OnboardingDraft,
  deps: ServiceDeps,
): ServiceResult<Readonly<{ submissionId: string; draft: OnboardingDraft; verification: VerificationStatus }>> => {
  const sessionResult = getSessionByAccessToken(state, accessToken, deps.now());
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const userId = sessionResult.value.userId;
  const idempotencyStoreKey = `${userId}:${idempotencyKey}`;
  const existingSubmission = state.submissionsByUserAndIdempotencyKey[idempotencyStoreKey];
  if (existingSubmission) {
    return ok({
      state,
      data: {
        submissionId: existingSubmission.submissionId,
        draft: existingSubmission.draft,
        verification: existingSubmission.verification,
      },
    });
  }

  const parsedDraft = OnboardingDraftSchema.parse(draft);
  const verification = VerificationStatusSchema.parse({
    status: "IN_PROGRESS",
    updatedAt: toIso(deps.now()),
    details: { reasons: [] },
  });
  const submissionId = deps.createSubmissionId();
  const submission: StoredSubmission = {
    submissionId,
    draft: parsedDraft,
    verification,
  };

  const nextState: ApiState = {
    ...state,
    onboardingDraftsByUserId: {
      ...state.onboardingDraftsByUserId,
      [userId]: parsedDraft,
    },
    verificationByUserId: {
      ...state.verificationByUserId,
      [userId]: verification,
    },
    submissionsByUserAndIdempotencyKey: {
      ...state.submissionsByUserAndIdempotencyKey,
      [idempotencyStoreKey]: submission,
    },
  };

  return ok({
    state: nextState,
    data: {
      submissionId,
      draft: parsedDraft,
      verification,
    },
  });
};

export const verificationStatus = (
  state: ApiState,
  accessToken: string,
  deps: ServiceDeps,
): ServiceResult<Readonly<{ verification: VerificationStatus }>> => {
  const sessionResult = getSessionByAccessToken(state, accessToken, deps.now());
  if (!sessionResult.ok) {
    return sessionResult;
  }

  const userId = sessionResult.value.userId;
  const existing = state.verificationByUserId[userId];
  const verification =
    existing ??
    VerificationStatusSchema.parse({
      status: "NOT_STARTED",
      updatedAt: toIso(deps.now()),
      details: { reasons: [] },
    });

  return ok({
    state,
    data: { verification },
  });
};
