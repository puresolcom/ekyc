import { compare } from "bcryptjs";
import { randomBytes, randomUUID } from "node:crypto";
import type { ServiceDeps } from "./services.js";

export const createServiceDeps = (): ServiceDeps => ({
  now: () => new Date(),
  createToken: () => randomBytes(24).toString("hex"),
  createSubmissionId: () => `SUB-${randomUUID()}`,
  verifyPassword: (plaintext, hash) => compare(plaintext, hash),
});
