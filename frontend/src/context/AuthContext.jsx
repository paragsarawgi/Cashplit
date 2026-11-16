import { createContext, useState, useEffect } from "react";
import API_BASE_URL from "../config/api.js";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    const checkAuth = async () => {
        try {
        const response = await fetch(`${API_BASE_URL}/me`, {
            method: "GET",
            credentials: "include",
        });

        if (!response.ok) {
            setUser(null);
            return;
        }

        const data = await response.json();
        setUser(data.user);
        } catch (error) {
        console.error("Authentication check failed:", error);
        setUser(null);
        } finally {
        setIsLoading(false);
        }
    };
    checkAuth();
    }, []);
  const logout = async () => {
  const response = await fetch(`${API_BASE_URL}/logout`, {
    method: "POST",
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Logout failed. Please try again.");
  }

  setUser(null);
};
  const value = {
    user,
    setUser,
    isLoading,
    setIsLoading,
    logout
  };
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;
