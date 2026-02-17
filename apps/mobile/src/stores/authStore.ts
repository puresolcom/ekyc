import AsyncStorage from "@react-native-async-storage/async-storage";
import { SessionSchema, type Session, type User } from "@ekyc/contracts";
import { create } from "zustand";
import { loginRequest, meRequest, refreshRequest } from "../lib/api";

const SESSION_STORAGE_KEY = "@ekyc/mobile/session";
const SESSION_EXPIRED_MESSAGE = "Your session expired. Please sign in again.";

export type AsyncStatus = "idle" | "loading" | "success" | "error";

type AuthState = Readonly<{
  session: Session | null;
  user: User | null;
  isHydrating: boolean;
  message: string | null;
  bootstrapStatus: AsyncStatus;
  signInStatus: AsyncStatus;
  bootstrap: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<boolean>;
  setSession: (session: Session) => Promise<void>;
  signOut: () => Promise<void>;
  expireSession: () => Promise<void>;
  clearMessage: () => void;
}>;

const isExpired = (session: Session): boolean => new Date(session.expiresAt).getTime() <= Date.now();

const readStoredSession = async (): Promise<Session | null> => {
  const raw = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return SessionSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
};

const writeStoredSession = async (session: Session | null): Promise<void> => {
  if (!session) {
    await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    return;
  }

  await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
};

export const useAuthStore = create<AuthState>()((set, get) => ({
  session: null,
  user: null,
  isHydrating: true,
  message: null,
  bootstrapStatus: "idle",
  signInStatus: "idle",
  bootstrap: async () => {
    set(() => ({
      isHydrating: true,
      bootstrapStatus: "loading",
    }));
    const storedSession = await readStoredSession();

    if (!storedSession) {
      await writeStoredSession(null);
      set(() => ({
        session: null,
        user: null,
        isHydrating: false,
        bootstrapStatus: "success",
      }));
      return;
    }

    if (isExpired(storedSession)) {
      await writeStoredSession(null);
      set(() => ({
        session: null,
        user: null,
        isHydrating: false,
        message: SESSION_EXPIRED_MESSAGE,
        bootstrapStatus: "error",
      }));
      return;
    }

    const meResult = await meRequest(storedSession.accessToken);
    if (meResult.ok) {
      set(() => ({
        session: storedSession,
        user: meResult.data.user,
        isHydrating: false,
        bootstrapStatus: "success",
      }));
      return;
    }

    if (meResult.error.error.code !== "UNAUTHORIZED") {
      await writeStoredSession(null);
      set(() => ({
        session: null,
        user: null,
        isHydrating: false,
        message: "Could not restore session. Please sign in again.",
        bootstrapStatus: "error",
      }));
      return;
    }

    const refreshResult = await refreshRequest({ refreshToken: storedSession.refreshToken });
    if (!refreshResult.ok) {
      await get().expireSession();
      set(() => ({ isHydrating: false, bootstrapStatus: "error" }));
      return;
    }

    const refreshedSession = refreshResult.data.session;
    const refreshedMeResult = await meRequest(refreshedSession.accessToken);
    if (!refreshedMeResult.ok) {
      await get().expireSession();
      set(() => ({ isHydrating: false, bootstrapStatus: "error" }));
      return;
    }

    await writeStoredSession(refreshedSession);
    set(() => ({
      session: refreshedSession,
      user: refreshedMeResult.data.user,
      isHydrating: false,
      message: null,
      bootstrapStatus: "success",
    }));
  },
  signIn: async (email, password) => {
    set(() => ({
      signInStatus: "loading",
      message: null,
    }));

    const result = await loginRequest({ email, password });
    if (!result.ok) {
      set(() => ({
        message: result.error.error.message,
        signInStatus: "error",
      }));
      return false;
    }

    await writeStoredSession(result.data.session);
    set(() => ({
      session: result.data.session,
      user: result.data.user,
      message: null,
      signInStatus: "success",
    }));
    return true;
  },
  setSession: async (session) => {
    await writeStoredSession(session);
    set(() => ({
      session,
      message: null,
    }));
  },
  signOut: async () => {
    await writeStoredSession(null);
    set(() => ({
      session: null,
      user: null,
      message: null,
      signInStatus: "idle",
    }));
  },
  expireSession: async () => {
    await writeStoredSession(null);
    set(() => ({
      session: null,
      user: null,
      message: SESSION_EXPIRED_MESSAGE,
      signInStatus: "idle",
    }));
  },
  clearMessage: () => {
    set(() => ({ message: null }));
  },
}));
