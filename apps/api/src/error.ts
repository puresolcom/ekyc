import type { Response } from "express";
import { ApiErrorSchema, type ApiError, type ApiErrorCode } from "@ekyc/contracts";

export type ServiceError = Readonly<{
  status: number;
  code: ApiErrorCode;
  message: string;
  details?: Record<string, unknown>;
}>;

const getRequestId = (res: Response): string | undefined => {
  const locals = res.locals as { requestId?: string };
  return locals.requestId;
};

export const toApiError = (input: ServiceError, requestId?: string): ApiError =>
  ApiErrorSchema.parse({
    error: {
      code: input.code,
      message: input.message,
      ...(requestId ? { requestId } : {}),
      ...(input.details ? { details: input.details } : {}),
    },
  });

export const sendError = (res: Response, input: ServiceError): Response =>
  res.status(input.status).json(toApiError(input, getRequestId(res)));

export const validationError = (fieldErrors: Record<string, string>): ServiceError => ({
  status: 400,
  code: "VALIDATION_ERROR",
  message: "Invalid input",
  details: { fieldErrors },
});
