import { createContext, useContext, useState, useEffect } from "react";
import Swal from "sweetalert2";
import type { AuthContextType, User } from "../types/types";

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

function safeJSONParse<T>(value: string | null): T | null {
  if (!value || value === "undefined" || value === "null") return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    const storedUser = safeJSONParse<User>(localStorage.getItem("user"));
    const storedToken = localStorage.getItem("token");
    if (storedUser && storedToken) {
      setUser(storedUser);
      setAccessToken(storedToken);
    }
  }, []);

  const saveUser = (body: { user: User; accessToken: string }) => {
    const { user: loggedUser, accessToken: token } = body;
    setUser(loggedUser);
    setAccessToken(token);
    localStorage.setItem("user", JSON.stringify(loggedUser));
    localStorage.setItem("token", token);
  };

  const logout = () => {
    setUser(null);
    setAccessToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    Swal.fire("Logged out", "You have been logged out", "info");
  };

  const getAccessToken = () => accessToken;

  return (
    <AuthContext.Provider value={{ user, accessToken, saveUser, logout, getAccessToken }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
