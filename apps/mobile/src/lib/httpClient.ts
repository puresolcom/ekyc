import { ApiBaseUrl, RefreshInputSchema, SessionSchema, type Session } from "@ekyc/contracts";
import axios from "axios";
import { createAuthRetryHandler } from "./httpInterceptor";
import { useAuthStore } from "../stores/authStore";

const baseURL = process.env.EXPO_PUBLIC_API_BASE_URL ?? ApiBaseUrl;

const refreshClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    "content-type": "application/json",
  },
});

let refreshPromise: Promise<Session | null> | null = null;

const refreshSessionOnce = async (refreshToken: string): Promise<Session | null> => {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const parsedInput = RefreshInputSchema.parse({ refreshToken });
      const response = await refreshClient.post<unknown>("/v1/auth/refresh", parsedInput);
      const parsed = SessionSchema.parse((response.data as { session: unknown }).session);
      await useAuthStore.getState().setSession(parsed);
      return parsed;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

export const httpClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    "content-type": "application/json",
  },
});

httpClient.interceptors.response.use(
  (response) => response,
  createAuthRetryHandler(httpClient, {
    getSession: () => useAuthStore.getState().session,
    refreshSession: refreshSessionOnce,
    onRefreshFailed: () => useAuthStore.getState().expireSession(),
  }),
);
