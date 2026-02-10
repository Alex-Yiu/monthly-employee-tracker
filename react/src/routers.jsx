// src/routers.jsx
import React from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";

import Dashboard from "./Pages/dashboard";
import Tracker from "./Pages/Tracker";
import Logs from "./Pages/Logs";
import Login from "./Pages/Login";
import SignUp from "./Pages/SignUp";
import ForgotPass from "./Pages/forgotpass";

import PrivateRoute from "./components/PrivateRoute";

const router = createBrowserRouter([
  /* =========================
     PUBLIC ROUTES
     ========================= */

  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/signup",
    element: <SignUp />,
  },
  {
    path: "/forgot-password",
    element: <ForgotPass />,
  },

  /* =========================
     PROTECTED ROUTES
     ========================= */

  {
    element: <PrivateRoute />,
    children: [
      {
        path: "/",
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: "/dashboard",
        element: <Dashboard />,
      },
      {
        path: "/tracker",
        element: <Tracker />,
      },
      {
        path: "/logs",
        element: <Logs />,
      },
    ],
  },

  /* =========================
     FALLBACK
     ========================= */

  {
    path: "*",
    element: <Navigate to="/login" replace />,
  },
]);

export default router;
