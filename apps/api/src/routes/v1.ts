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
  requireAccessToken,
  requireIdempotencyKey,
} from "../http.js";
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

  router.get("/user/me", (req, res) => {
    const accessTokenResult = requireAccessToken(req);
    if (!accessTokenResult.ok) {
      return sendError(res, accessTokenResult.error);
    }

    const result = me(store.read(), accessTokenResult.value, serviceDeps);
    return applyServiceResult(result, store, res);
  });

  router.post("/verification/submit", (req, res) => {
    const accessTokenResult = requireAccessToken(req);
    if (!accessTokenResult.ok) {
      return sendError(res, accessTokenResult.error);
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
      accessTokenResult.value,
      idempotencyKeyResult.value,
      parsed.data,
      serviceDeps,
    );
    return applyServiceResult(result, store, res, 201);
  });

  router.get("/verification/status", (req, res) => {
    const accessTokenResult = requireAccessToken(req);
    if (!accessTokenResult.ok) {
      return sendError(res, accessTokenResult.error);
    }

    const result = verificationStatus(store.read(), accessTokenResult.value, serviceDeps);
    return applyServiceResult(result, store, res);
  });

  return router;
};
