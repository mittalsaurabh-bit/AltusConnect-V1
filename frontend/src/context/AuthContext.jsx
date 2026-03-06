import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, authStorage } from "@/lib/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const bootstrap = async () => {
    const token = authStorage.getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await api.get("/me");
      setUser(response.data);
    } catch {
      authStorage.clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    bootstrap();
  }, []);

  const login = async (email, password) => {
    const response = await api.post("/auth/login", { email, password });
    authStorage.setToken(response.data.access_token);
    setUser(response.data.user);
    return response.data.user;
  };

  const register = async (email, password) => {
    const response = await api.post("/auth/register", { email, password });
    authStorage.setToken(response.data.access_token);
    setUser(response.data.user);
    return response.data.user;
  };

  const refreshProfile = async () => {
    const response = await api.get("/me");
    setUser(response.data);
    return response.data;
  };

  const saveContact = async (payload) => {
    const response = await api.put("/me/contact", payload);
    setUser(response.data);
    return response.data;
  };

  const logout = () => {
    authStorage.clearToken();
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(authStorage.getToken()),
      login,
      register,
      logout,
      saveContact,
      refreshProfile,
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
};
