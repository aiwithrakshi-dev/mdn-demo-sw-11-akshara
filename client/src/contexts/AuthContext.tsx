// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import type { MemberRole, PlatformRole } from "../../../shared/learning/constants";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  platformRole: PlatformRole;
  locale: "en" | "kn" | "hi";
  theme: "light" | "dark";
  orgId: string | null;
  orgName: string | null;
  orgKind: "family" | "school" | null;
  memberRole: MemberRole | null;
  guardianVerified: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  demoMode: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  setTheme: (theme: "light" | "dark") => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  demoMode: true,
  refresh: async () => {},
  logout: async () => {},
  setTheme: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(true);

  const applyThemeClass = (theme: "light" | "dark") => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", theme === "dark");
  };

  const refresh = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: AuthUser | null; demoMode: boolean }>("/api/v1/auth/me");
      setUser(data.user);
      setDemoMode(data.demoMode);
      applyThemeClass(data.user?.theme ?? "light");
    } catch {
      setUser(null);
      applyThemeClass("light");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await apiFetch("/api/v1/auth/logout", { method: "POST" });
    setUser(null);
    applyThemeClass("light");
  }, []);

  const setTheme = useCallback(
    async (theme: "light" | "dark") => {
      applyThemeClass(theme);
      setUser((prev) => (prev ? { ...prev, theme } : prev));
      if (user) {
        await apiFetch("/api/v1/auth/preferences", {
          method: "PATCH",
          body: JSON.stringify({ theme }),
        }).catch(() => {});
      }
    },
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, loading, demoMode, refresh, logout, setTheme }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
