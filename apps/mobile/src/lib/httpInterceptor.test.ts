import type { Session } from "@ekyc/contracts";
import type { AxiosError, AxiosInstance } from "axios";
import { describe, expect, it, vi } from "vitest";
import { createAuthRetryHandler } from "./httpInterceptor";

const createAxiosError = (input: {
  status?: number;
  code?: string;
  config?: Record<string, unknown>;
}): AxiosError =>
  ({
    config: (input.config ?? { url: "/v1/user/me", headers: {} }) as unknown as AxiosError["config"],
    response: {
      status: input.status,
      data: input.code ? { error: { code: input.code } } : undefined,
    },
  }) as AxiosError;

const session = {
  accessToken: "new-access-token",
  refreshToken: "refresh-token",
  expiresAt: "2099-12-01T00:00:00.000Z",
} satisfies Session;

describe("createAuthRetryHandler", () => {
  it("refreshes once and retries original request once on 401", async () => {
    const request = vi.fn().mockResolvedValue({ data: { ok: true } });
    const refreshSession = vi.fn().mockResolvedValue(session);
    const onRefreshFailed = vi.fn().mockResolvedValue(undefined);

    const client = { request } as unknown as AxiosInstance;
    const handler = createAuthRetryHandler(client, {
      getSession: () => session,
      refreshSession,
      onRefreshFailed,
    });

    const error = createAxiosError({ status: 401 });
    await handler(error);

    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledTimes(1);
    expect(onRefreshFailed).not.toHaveBeenCalled();
    expect(request.mock.calls[0][0]).toMatchObject({
      _retry: true,
      headers: {
        authorization: `Bearer ${session.accessToken}`,
      },
    });
  });

  it("does not retry again when request already has _retry flag", async () => {
    const request = vi.fn();
    const refreshSession = vi.fn();

    const client = { request } as unknown as AxiosInstance;
    const handler = createAuthRetryHandler(client, {
      getSession: () => session,
      refreshSession,
      onRefreshFailed: vi.fn().mockResolvedValue(undefined),
    });

    const error = createAxiosError({ status: 401, config: { _retry: true, headers: {} } });

    await expect(handler(error)).rejects.toBe(error);
    expect(refreshSession).not.toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();
  });

  it("ensures only one refresh retry and no infinite loop across repeated 401 errors", async () => {
    const request = vi.fn().mockResolvedValue({ data: { ok: true } });
    const refreshSession = vi.fn().mockResolvedValue(session);

    const client = { request } as unknown as AxiosInstance;
    const handler = createAuthRetryHandler(client, {
      getSession: () => session,
      refreshSession,
      onRefreshFailed: vi.fn().mockResolvedValue(undefined),
    });

    await handler(createAxiosError({ status: 401 }));
    await expect(handler(createAxiosError({ status: 401, config: { _retry: true, headers: {} } }))).rejects.toBeTruthy();

    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("retries on TOKEN_EXPIRED code and logs out when refresh fails", async () => {
    const request = vi.fn();
    const refreshSession = vi.fn().mockResolvedValue(null);
    const onRefreshFailed = vi.fn().mockResolvedValue(undefined);

    const client = { request } as unknown as AxiosInstance;
    const handler = createAuthRetryHandler(client, {
      getSession: () => session,
      refreshSession,
      onRefreshFailed,
    });

    const error = createAxiosError({ status: 400, code: "TOKEN_EXPIRED" });

    await expect(handler(error)).rejects.toBe(error);
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(onRefreshFailed).toHaveBeenCalledTimes(1);
    expect(request).not.toHaveBeenCalled();
  });
});
