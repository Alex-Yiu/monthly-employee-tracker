// src/Pages/Login.jsx
import axios from "axios";
import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IconEye, IconEyeOff } from "@tabler/icons-react";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const handleLogin = async (e) => {
  e.preventDefault();
  setLoading(true);
  setErrorMsg("");

  try {
    // Use full URL or axios directly for CSRF (bypasses /api baseURL)
    await axios.get('http://localhost:8000/sanctum/csrf-cookie', {
      withCredentials: true,
    });

    // Now use your api instance for the actual login (which goes to /api/login)
    const response = await api.post("/login", {
      email,
      password,
    });

    console.log("Login success:", response.data);
    console.log("Request headers:", api.defaults.headers.common);

    const userData = response.data.user;
    login(userData);
    localStorage.setItem("user", JSON.stringify(userData));

    navigate("/");
  } catch (err) {
    console.error("Login failed:", err.response?.data || err.message);
    const msg = err.response?.data?.message || "Login failed. Check email/password.";
    setErrorMsg(msg);
  } finally {
    setLoading(false);
  }
  };

  // Return JSX remains EXACTLY the same as your current code
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white overflow-hidden relative">
      {/* Full-screen loading overlay */}
      {loading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <span className="loader" />
            <p className="text-white text-lg font-medium">Logging in...</p>
          </div>
        </div>
      )}

      {/* Left Side - White Login Form Panel */}
      <div className="md:w-1/2 flex flex-col justify-center items-center px-6 md:px-12 lg:px-16 bg-white h-screen md:h-auto relative">
        {/* Logo + Title - positioned at TOP-LEFT */}
        <div className="absolute top-6 left-6 md:top-8 md:left-8 lg:top-10 lg:left-10 z-10">
          <div className="flex items-center gap-3 opacity-90">
            <img
              src="/ocd_logo.svg"
              alt="OCD Logo"
              className="h-7 w-7 md:h-8 md:w-8 object-contain drop-shadow-sm"
            />
            <div className="flex flex-col">
              <h2 className="text-lg md:text-xl font-bold text-gray-900">
                Employee Monthly Tracker
              </h2>
              <p className="text-xs text-gray-600">
                Office Of Civil Defense
              </p>
            </div>
          </div>
        </div>

        {/* Main centered content */}
        <div className="w-full max-w-md mt-20 md:mt-24 lg:mt-28">
          {/* Welcome Back */}
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-made-outer-sans-regular text-gray-900 mb-2">
              Welcome Back
            </h1>
            <p className="text-base text-gray-600">
              Please login to your account
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            {/* Email */}
            <div>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                disabled={loading}
                className="w-full px-5 py-3.5 border border-gray-300 rounded-[10px] focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all bg-[#F5F7F9] text-sm disabled:opacity-60 disabled:cursor-not-allowed placeholder:text-gray-500 shadow-none"
                placeholder="Email address"
              />
            </div>

            {/* Password */}
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                className="w-full px-5 py-3.5 border border-gray-300 rounded-[10px] focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all bg-[#F5F7F9] text-sm pr-14 disabled:opacity-60 disabled:cursor-not-allowed placeholder:text-gray-500 shadow-none"
                placeholder="Password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
                className="absolute inset-y-0 right-5 flex items-center text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
              >
                {showPassword ? <IconEyeOff size={20} /> : <IconEye size={20} />}
              </button>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <p className="text-red-600 text-sm text-center font-medium">{errorMsg}</p>
            )}

            {/* Forgot Password */}
            <div className="flex justify-end -mt-2">
              <Link
                to="/forgot-password"
                className="text-orange-600 hover:text-orange-800 font-medium transition-colors text-sm"
              >
                Forgot password?
              </Link>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 text-white py-3.5 rounded-[10px] font-bold text-base hover:bg-orange-600 transition-colors shadow-lg disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          {/* Sign Up Link */}
          <div className="mt-6 text-center text-gray-600 text-sm">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="text-orange-600 font-bold hover:text-orange-800 transition-colors"
            >
              Sign up
            </Link>
          </div>
        </div>
      </div>

      {/* Right Panel - Orange Illustration Background */}
      <div className="hidden md:block md:w-1/2 bg-[#F28920] relative overflow-hidden">
        <img
          src="/i_dash.svg"
          alt="Dashboard Illustration"
          className="absolute bottom-0 right-0 w-4/5 lg:w-3/4 xl:w-2/3 object-contain"
        />
      </div>
    </div>
  );
}