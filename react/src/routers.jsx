import React from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import Dashboard from "./Pages/dashboard";
import Tracker from "./Pages/Tracker";
import Logs from "./Pages/Logs";
import Profile from "./Pages/Profile";
import Users from "./Pages/Users";
import Login from "./Pages/Login";
import SignUp from "./Pages/SignUp";
import RecoverAccount from "./Pages/RecoverAccount";
import ResetPassword from "./Pages/ResetPassword";
import PrivateRoute from "./components/PrivateRoute";
import UserBalance from "./Pages/UserBalance";

const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/signup",
    element: <SignUp />,
  },
  {
    path: "/recover-account",
    element: <RecoverAccount />,
  },
  {
    path: "/reset-password",
    element: <ResetPassword />,
  },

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
      {
        path: "/profile",
        element: <Profile />,
      },
      {
        path: "/users",
        element: <Users />,
      },

      {
        path: "/user-balance",
        element: <UserBalance />,
      },

    ],
  },

  {
    path: "*",
    element: <Navigate to="/login" replace />,
  },
]);

export default router;
