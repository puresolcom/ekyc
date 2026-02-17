import type { Session } from "@ekyc/contracts";
import type { AxiosError, AxiosInstance, AxiosRequestConfig } from "axios";

export type RetryableRequestConfig = AxiosRequestConfig & {
  _retry?: boolean;
};

type AuthInterceptorDeps = Readonly<{
  getSession: () => Session | null;
  refreshSession: (refreshToken: string) => Promise<Session | null>;
  onRefreshFailed: () => Promise<void>;
}>;

export const shouldRefreshFromError = (error: AxiosError): boolean => {
  const status = error.response?.status;
  const code = (error.response?.data as { error?: { code?: string } } | undefined)?.error?.code;
  return status === 401 || code === "TOKEN_EXPIRED";
};

export const createAuthRetryHandler = (client: AxiosInstance, deps: AuthInterceptorDeps) => {
  return async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    if (!originalRequest || originalRequest._retry || !shouldRefreshFromError(error)) {
      return Promise.reject(error);
    }

    const session = deps.getSession();
    if (!session?.refreshToken) {
      await deps.onRefreshFailed();
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const refreshedSession = await deps.refreshSession(session.refreshToken);

    if (!refreshedSession) {
      await deps.onRefreshFailed();
      return Promise.reject(error);
    }

    originalRequest.headers = {
      ...(originalRequest.headers ?? {}),
      authorization: `Bearer ${refreshedSession.accessToken}`,
    };

    return client.request(originalRequest);
  };
};
