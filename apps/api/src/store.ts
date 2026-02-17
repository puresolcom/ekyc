import { hashSync } from "bcryptjs";
import {
  UserSchema,
  type OnboardingDraft,
  type Session,
  type User,
  type VerificationStatus,
} from "@ekyc/contracts";

export type StoredUser = Readonly<User & { passwordHash: string }>;
export type StoredSession = Readonly<Session & { userId: User["id"] }>;
export type StoredSubmission = Readonly<{
  submissionId: string;
  draft: OnboardingDraft;
  verification: VerificationStatus;
}>;

export type ApiState = Readonly<{
  users: readonly StoredUser[];
  sessions: readonly StoredSession[];
  onboardingDraftsByUserId: Readonly<Record<string, OnboardingDraft>>;
  verificationByUserId: Readonly<Record<string, VerificationStatus>>;
  submissionsByUserAndIdempotencyKey: Readonly<Record<string, StoredSubmission>>;
}>;

export type Store = Readonly<{
  read: () => ApiState;
  write: (nextState: ApiState) => void;
}>;

const seedUser = (): StoredUser => ({
  ...UserSchema.parse({
    id: "USR-001",
    email: "jane.doe@example.com",
    fullName: "Jane Doe",
  }),
  passwordHash: hashSync("password123", 10),
});

export const createInitialState = (): ApiState => ({
  users: [seedUser()],
  sessions: [],
  onboardingDraftsByUserId: {},
  verificationByUserId: {},
  submissionsByUserAndIdempotencyKey: {},
});

export const createStore = (initialState: ApiState): Store => {
  let state = initialState;

  return {
    read: () => state,
    write: (nextState: ApiState) => {
      state = nextState;
    },
  };
};
