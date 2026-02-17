import { Router } from "express";
import {
  LoginInputSchema,
  RefreshInputSchema,
  SubmitVerificationInputSchema,
} from "@ekyc/contracts";
import { sendError, validationError } from "../error.js";
import {
  applyServiceResult,
  fieldErrorsFromIssues,
  requireIdempotencyKey,
} from "../http.js";
import { createRequireAuth } from "../middleware/auth.js";
import {
  login,
  me,
  refresh,
  submitVerification,
  verificationStatus,
  type ServiceDeps,
} from "../services.js";
import type { Store } from "../store.js";

export const createV1Router = (store: Store, serviceDeps: ServiceDeps): Router => {
  const router = Router();
  const requireAuth = createRequireAuth(store, serviceDeps);

  router.post("/auth/login", async (req, res) => {
    const parsed = LoginInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, validationError(fieldErrorsFromIssues(parsed.error.issues)));
    }

    const result = await login(store.read(), parsed.data, serviceDeps);
    return applyServiceResult(result, store, res);
  });

  router.post("/auth/refresh", (req, res) => {
    const parsed = RefreshInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, validationError(fieldErrorsFromIssues(parsed.error.issues)));
    }

    const result = refresh(store.read(), parsed.data, serviceDeps);
    return applyServiceResult(result, store, res);
  });

  router.use("/user", requireAuth);
  router.use("/verification", requireAuth);

  router.get("/user/me", (req, res) => {
    if (!req.authUserId) {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Missing authentication context",
      });
    }

    const result = me(store.read(), req.authUserId);
    return applyServiceResult(result, store, res);
  });

  router.post("/verification/submit", (req, res) => {
    if (!req.authUserId) {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Missing authentication context",
      });
    }

    const idempotencyKeyResult = requireIdempotencyKey(req);
    if (!idempotencyKeyResult.ok) {
      return sendError(res, idempotencyKeyResult.error);
    }

    const parsed = SubmitVerificationInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, validationError(fieldErrorsFromIssues(parsed.error.issues)));
    }

    const result = submitVerification(
      store.read(),
      req.authUserId,
      idempotencyKeyResult.value,
      parsed.data,
      serviceDeps,
    );
    return applyServiceResult(result, store, res, 201);
  });

  router.get("/verification/status", (req, res) => {
    if (!req.authUserId) {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Missing authentication context",
      });
    }

    const result = verificationStatus(store.read(), req.authUserId, serviceDeps);
    return applyServiceResult(result, store, res);
  });

  return router;
};
