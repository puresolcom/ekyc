import type { Request, Response } from "express";
import type { ZodIssue } from "zod";
import { sendError, type ServiceError } from "./error.js";
import { err, ok, type Result } from "./result.js";
import type { Store } from "./store.js";
import type { ServiceResult } from "./services.js";

export const fieldErrorsFromIssues = (issues: readonly ZodIssue[]): Record<string, string> =>
  issues.reduce<Record<string, string>>((accumulator, issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "body";
    return {
      ...accumulator,
      [path]: issue.message,
    };
  }, {});

export const parseBearerToken = (authorizationHeader: string | undefined): string | null => {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, token] = authorizationHeader.split(" ");
  if (scheme !== "Bearer" || !token) {
    return null;
  }

  return token;
};

export const requireAccessToken = (req: Request): Result<string, ServiceError> => {
  const accessToken = parseBearerToken(req.header("authorization"));
  if (!accessToken) {
    return err({
      status: 401,
      code: "UNAUTHORIZED",
      message: "Missing or invalid bearer token",
    });
  }

  return ok(accessToken);
};

export const requireIdempotencyKey = (req: Request): Result<string, ServiceError> => {
  const idempotencyKey = req.header("Idempotency-Key");
  if (!idempotencyKey || idempotencyKey.trim().length === 0) {
    return err({
      status: 400,
      code: "BAD_REQUEST",
      message: "Missing Idempotency-Key header",
    });
  }

  return ok(idempotencyKey.trim());
};

export const toUnhandledServiceError = (_unknownError: unknown): ServiceError => ({
  status: 500,
  code: "INTERNAL_ERROR",
  message: "Unexpected server error",
});

export const applyServiceResult = <T>(
  result: ServiceResult<T>,
  store: Store,
  res: Response,
  successStatus = 200,
): Response => {
  if (!result.ok) {
    return sendError(res, result.error);
  }

  store.write(result.value.state);
  return res.status(successStatus).json(result.value.data);
};
