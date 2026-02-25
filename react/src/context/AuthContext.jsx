// src/context/AuthContext.jsx
import React, { createContext, useState, useEffect } from "react";
import api from "../api/axios";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user from localStorage on refresh
  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
    }

    setLoading(false);
  }, []);

  // LOGIN
  const login = (userData, token) => {
    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.setItem("token", token);
    setUser(userData);
  };

  // ✅ UPDATE USER (for profile photo update / name update etc.)
  const updateUser = (patch) => {
    setUser((prev) => {
      const updated = { ...prev, ...patch };
      localStorage.setItem("user", JSON.stringify(updated));
      return updated;
    });
  };

  // LOGOUT
  const logout = async () => {
    try {
      await api.post("/logout");
    } catch (e) {
      // ignore backend error
    }

    localStorage.removeItem("user");
    localStorage.removeItem("token");
    
      // ✅ optional but recommended
    localStorage.removeItem("dashboard_filter_v1");

    setUser(null);
  };

  return (
    <AuthContext.Provider         
      value={{
        user,
        login,
        updateUser, // ✅ added
        logout,
        loading,
        isAuthenticated: !!user,
        isAdmin: user?.role === "admin",
        isEmployee: user?.role === "employee",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
