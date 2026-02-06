// src/Pages/ForgotPass.jsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

export default function ForgotPass() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setErrorMsg("");

    try {
      const response = await api.post("/forgot-password", { email });
      setMessage("Reset link sent to your email!");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to send reset link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white overflow-hidden relative">
      {/* Full-screen loading overlay */}
      {loading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <span className="loader" />
            <p className="text-white text-lg font-medium">Sending reset link...</p>
          </div>
        </div>
      )}

      {/* Left Side - White Form Panel (inputs here) */}
      <div className="md:w-1/2 flex flex-col justify-center items-center px-6 md:px-12 lg:px-16 bg-white h-screen md:h-auto relative">
        {/* Logo + Title - top-left */}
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

        {/* Form content */}
        <div className="w-full max-w-md mt-20 md:mt-24 lg:mt-28">
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-made-outer-sans-regular text-gray-900 mb-2">
              Reset Password
            </h1>
            <p className="text-base text-gray-600">
              Enter your email to receive a reset link
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              disabled={loading}
              className="w-full px-5 py-4 border border-gray-300 rounded-[10px] focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all bg-[#F5F7F9] text-sm disabled:opacity-60 disabled:cursor-not-allowed placeholder:text-gray-500 shadow-none"
              placeholder="Email address"
            />

            {message && (
              <p className="text-green-600 text-sm text-center font-medium">{message}</p>
            )}
            {errorMsg && (
              <p className="text-red-600 text-sm text-center font-medium">{errorMsg}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 text-white py-3.5 rounded-[10px] font-bold text-base hover:bg-orange-600 transition-colors shadow-lg disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              Send Reset Link
            </button>
          </form>

          <div className="mt-6 text-center text-gray-600 text-sm">
            <Link
              to="/login"
              className="text-orange-600 font-bold hover:text-orange-800 transition-colors"
            >
              Back to Login
            </Link>
          </div>
        </div>
      </div>

      {/* Right Side - Orange Panel (only illustration) */}
      <div className="md:w-1/2 bg-[#F28920] relative overflow-hidden h-screen md:h-auto">
        <img
          src="/i_dash.svg"
          alt="Dashboard Illustration"
          className="absolute bottom-0 right-0 w-3/5 md:w-4/5 lg:w-3/4 xl:w-2/3 object-contain"
        />
      </div>
    </div>
  );
}