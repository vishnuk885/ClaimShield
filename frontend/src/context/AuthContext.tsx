import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiClient, clearStoredToken, getStoredToken, setStoredToken } from "@/services/api";
import type { AuthResponse, User } from "@/types";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<User>;
  signup: (payload: {
    full_name: string;
    email: string;
    password: string;
    confirm_password: string;
    accept_terms: boolean;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const res = await apiClient.get<User>("/api/auth/me");
      setUser(res.data);
    } catch {
      clearStoredToken();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
    const handleUnauth = () => {
      setUser(null);
    };
    window.addEventListener("claimshield:unauthorized", handleUnauth);
    return () => window.removeEventListener("claimshield:unauthorized", handleUnauth);
  }, [refreshProfile]);

  const login = async (email: string, password: string, rememberMe: boolean): Promise<User> => {
    const res = await apiClient.post<AuthResponse>("/api/auth/login", {
      email,
      password,
      remember_me: rememberMe,
    });
    setStoredToken(res.data.access_token, rememberMe);
    setUser(res.data.user);
    return res.data.user;
  };

  const signup = async (payload: {
    full_name: string;
    email: string;
    password: string;
    confirm_password: string;
    accept_terms: boolean;
  }): Promise<User> => {
    const res = await apiClient.post<AuthResponse>("/api/auth/signup", payload);
    setStoredToken(res.data.access_token, true);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await apiClient.post("/api/auth/logout");
      }
    } catch {
      // Clear local session regardless
    } finally {
      clearStoredToken();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        signup,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
