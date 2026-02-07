// src/context/AuthContext.jsx
import React, { createContext, useState, useEffect } from "react";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        console.log("Rehydrated user from storage:", parsedUser); // debug
        setUser(parsedUser);
      } catch (e) {
        console.error("Failed to parse stored user:", e);
        localStorage.removeItem("user"); // Clean invalid data
      }
    } else {
      console.log("No user found in localStorage");
    }
    setLoading(false);
  }, []);

  const login = (userData) => {
    console.log("Logging in user:", userData);
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    console.log("Logging out user");
    localStorage.removeItem("user");
    // If you add token later, also remove it here:
    // localStorage.removeItem("token");
    setUser(null);
  };

  // Helper: Check if user is logged in
  const isAuthenticated = !!user;

  // Helper: Check if user is admin
  const isAdmin = user?.role === "admin";

  // Helper: Check if user is employee
  const isEmployee = user?.role === "employee" || !user?.role;

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        loading,
        isAuthenticated,
        isAdmin,
        isEmployee,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};