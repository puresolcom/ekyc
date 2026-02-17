import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { randomUUID } from "node:crypto";
import { sendError } from "./error.js";
import { toUnhandledServiceError } from "./http.js";
import { createV1Router } from "./routes/v1.js";
import { createInitialState, createStore } from "./store.js";
import { createServiceDeps } from "./deps.js";

export const createApp = () => {
  const app = express();
  const store = createStore(createInitialState());
  const serviceDeps = createServiceDeps();

  app.use(
    cors({
      origin: true,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use((req, res, next) => {
    const incomingRequestId = req.header("x-request-id");
    const requestId = incomingRequestId && incomingRequestId.trim().length > 0 ? incomingRequestId : randomUUID();
    (res.locals as { requestId?: string }).requestId = requestId;
    res.setHeader("x-request-id", requestId);
    next();
  });
  app.use("/v1", createV1Router(store, serviceDeps));

  app.use((_: Request, res: Response) =>
    sendError(res, {
      status: 404,
      code: "NOT_FOUND",
      message: "Route not found",
    }),
  );

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) =>
    sendError(res, toUnhandledServiceError(error)),
  );

  return app;
};
