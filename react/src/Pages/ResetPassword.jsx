// src/Pages/ResetPassword.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IconEye, IconEyeOff } from "@tabler/icons-react";
import api from "../api/axios";

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const navigate = useNavigate();

  const inputClass =
    "w-full px-5 py-3.5 border border-gray-300 rounded-[12px] focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all bg-[#F5F7F9] text-sm disabled:opacity-60 disabled:cursor-not-allowed placeholder:text-gray-500 shadow-none";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    const userId = sessionStorage.getItem("recovery_user_id");

    if (!userId) {
      setErrorMsg("Recovery session expired. Please recover your account again.");
      setLoading(false);
      return;
    }

    if (password !== passwordConfirmation) {
      setErrorMsg("Passwords do not match.");
      setLoading(false);
      return;
    }

    try {
      await api.post("/reset-recovered-password", {
        user_id: userId,
        password,
        password_confirmation: passwordConfirmation,
      });

      sessionStorage.removeItem("recovery_user_id");
      setSuccessMsg("Password updated successfully. Redirecting to login...");

      setTimeout(() => {
        navigate("/login");
      }, 1800);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Unable to reset password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white overflow-hidden relative">
      {loading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <span className="loader" />
            <p className="text-white text-lg font-medium">Updating password...</p>
          </div>
        </div>
      )}

      <div className="md:w-1/2 flex flex-col justify-center items-center px-6 md:px-12 lg:px-16 bg-white min-h-screen md:min-h-0 relative">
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
              <p className="text-xs text-gray-600">Office Of Civil Defense</p>
            </div>
          </div>
        </div>

        <div className="w-full max-w-lg mt-20 md:mt-24 lg:mt-28">
          <div className="text-center mb-7">
            <h1 className="text-3xl md:text-4xl font-made-outer-sans-regular text-gray-900 mb-2">
              Reset Password
            </h1>
            <p className="text-base text-gray-600">
              Enter your new password
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                className={`${inputClass} pr-14`}
                placeholder="New password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
                className="absolute inset-y-0 right-5 flex items-center text-gray-500 hover:text-gray-700 transition-colors"
              >
                {showPassword ? <IconEyeOff size={20} /> : <IconEye size={20} />}
              </button>
            </div>

            <div className="relative">
              <input
                type={showPasswordConfirmation ? "text" : "password"}
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                required
                disabled={loading}
                className={`${inputClass} pr-14`}
                placeholder="Confirm new password"
              />
              <button
                type="button"
                onClick={() => setShowPasswordConfirmation(!showPasswordConfirmation)}
                disabled={loading}
                className="absolute inset-y-0 right-5 flex items-center text-gray-500 hover:text-gray-700 transition-colors"
              >
                {showPasswordConfirmation ? <IconEyeOff size={20} /> : <IconEye size={20} />}
              </button>
            </div>

            {errorMsg && (
              <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200">
                <p className="text-red-700 text-sm text-center font-medium">{errorMsg}</p>
              </div>
            )}

            {successMsg && (
              <div className="px-4 py-3 rounded-xl bg-green-50 border border-green-200">
                <p className="text-green-700 text-sm text-center font-medium">{successMsg}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 text-white py-3.5 rounded-xl font-bold text-base hover:bg-orange-600 transition-colors shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Update Password
            </button>

            <div className="text-center text-sm text-gray-600">
              Back to{" "}
              <Link
                to="/login"
                className="text-orange-600 font-bold hover:text-orange-800 transition-colors"
              >
                Login
              </Link>
            </div>
          </form>
        </div>
      </div>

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