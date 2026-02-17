import type { NextFunction, Request, RequestHandler, Response } from "express";
import { sendError } from "../error.js";
import { parseBearerToken } from "../http.js";
import type { ServiceDeps } from "../services.js";
import type { Store } from "../store.js";

const isExpired = (expiresAt: string, now: Date): boolean => new Date(expiresAt).getTime() <= now.getTime();

export const createRequireAuth = (store: Store, deps: Pick<ServiceDeps, "now">): RequestHandler => {
  const middleware = (req: Request, res: Response, next: NextFunction): Response | void => {
    const accessToken = parseBearerToken(req.header("authorization"));
    if (!accessToken) {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Missing or invalid bearer token",
      });
    }

    const session = store.read().sessions.find((item) => item.accessToken === accessToken);
    if (!session || isExpired(session.expiresAt, deps.now())) {
      return sendError(res, {
        status: 401,
        code: "UNAUTHORIZED",
        message: "Invalid or expired token",
      });
    }

    req.authUserId = session.userId;
    return next();
  };

  return middleware;
};
