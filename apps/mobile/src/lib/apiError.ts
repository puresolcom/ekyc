import { ApiErrorSchema, type ApiError } from "@ekyc/contracts";
import { isAxiosError } from "axios";

const fallbackError = (message: string): ApiError =>
  ApiErrorSchema.parse({
    error: {
      code: "INTERNAL_ERROR",
      message,
    },
  });

export const parseApiError = (error: unknown): ApiError => {
  const directParsed = ApiErrorSchema.safeParse(error);
  if (directParsed.success) {
    return directParsed.data;
  }

  if (isAxiosError(error)) {
    const payloadParsed = ApiErrorSchema.safeParse(error.response?.data);
    if (payloadParsed.success) {
      return payloadParsed.data;
    }

    return fallbackError(error.message || "Network error");
  }

  if (error instanceof Error) {
    return fallbackError(error.message || "Unexpected error");
  }

  return fallbackError("Unexpected error");
};
