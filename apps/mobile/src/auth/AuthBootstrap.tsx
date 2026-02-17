import { useEffect } from "react";
import { useAuthStore } from "../stores/authStore";

export const AuthBootstrap = () => {
  const bootstrap = useAuthStore((state) => state.bootstrap);
  const session = useAuthStore((state) => state.session);
  const expireSession = useAuthStore((state) => state.expireSession);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (!session) {
      return;
    }

    const timeoutMs = Math.max(new Date(session.expiresAt).getTime() - Date.now(), 0);
    const timer = setTimeout(() => {
      void expireSession();
    }, timeoutMs);

    return () => clearTimeout(timer);
  }, [session, expireSession]);

  return null;
};
