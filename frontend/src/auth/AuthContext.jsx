import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  api,
  decodeToken,
  refreshSession,
  setAccessToken,
  setSessionExpiredHandler,
} from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // status: "loading" | "authed" | "anon"
  const [status, setStatus] = useState("loading");
  const [user, setUser] = useState(null);

  const loadUser = useCallback(async (token) => {
    setAccessToken(token);
    const claims = decodeToken(token) || {};
    let profile = null;
    try {
      const res = await api.get("/auth/me");
      profile = res.user;
    } catch {
      // /auth/me is optional — fall back to token claims
    }
    setUser({
      id: claims.id,
      role: claims.role,
      name: profile?.name || "",
      email: profile?.email || "",
    });
    setStatus("authed");
  }, []);

  const clear = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setStatus("anon");
  }, []);

  // Restore session from the refresh cookie on first load.
  useEffect(() => {
    let cancelled = false;
    refreshSession()
      .then((token) => !cancelled && loadUser(token))
      .catch(() => !cancelled && clear());
    return () => {
      cancelled = true;
    };
  }, [loadUser, clear]);

  useEffect(() => {
    setSessionExpiredHandler(clear);
  }, [clear]);

  const login = useCallback(
    async (email, password) => {
      const res = await api.post("/auth/login", { email, password });
      await loadUser(res.accessToken);
      return decodeToken(res.accessToken)?.role;
    },
    [loadUser]
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // cookie may already be gone; still clear locally
    }
    clear();
  }, [clear]);

  const value = useMemo(() => ({ status, user, login, logout }), [status, user, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
