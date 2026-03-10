// src/Pages/RecoverAccount.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function RecoverAccount() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [favoriteColorAnswer, setFavoriteColorAnswer] = useState("");
  const [petNameAnswer, setPetNameAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const navigate = useNavigate();

  const inputClass =
    "w-full px-5 py-3.5 border border-gray-300 rounded-[12px] focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all bg-[#F5F7F9] text-sm disabled:opacity-60 disabled:cursor-not-allowed placeholder:text-gray-500 shadow-none";

  const handleNameChange = (setter) => (e) => {
    const value = e.target.value;
    if (/^[a-zA-Z\s\-']*$/.test(value)) {
      setter(value);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim()
    ) {
      setErrorMsg("First Name, Last Name, and Email are required.");
      setLoading(false);
      return;
    }

    if (!favoriteColorAnswer.trim() && !petNameAnswer.trim()) {
      setErrorMsg("Please answer at least one recovery question.");
      setLoading(false);
      return;
    }

    try {
      const res = await api.post("/recover-account", {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        favorite_color_answer: favoriteColorAnswer.trim(),
        pet_name_answer: petNameAnswer.trim(),
      });

      const userId = res.data?.user_id;

      if (!userId) {
        throw new Error("Recovery verification failed.");
      }

      sessionStorage.setItem("recovery_user_id", String(userId));
      navigate("/reset-password");
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Unable to recover account."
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
            <p className="text-white text-lg font-medium">Verifying account...</p>
          </div>
        </div>
      )}

      {/* Left Side */}
      <div className="md:w-1/2 flex flex-col justify-center items-center px-6 md:px-12 lg:px-16 bg-white min-h-screen md:min-h-0 relative">
        {/* Logo */}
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

        {/* Form */}
        <div className="w-full max-w-lg mt-20 md:mt-24 lg:mt-28">
          <div className="text-center mb-7">
            <h1 className="text-3xl md:text-4xl font-made-outer-sans-regular text-gray-900 mb-2">
              Recover Account
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-gray-800 mb-2">
                Account identification
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={firstName}
                  onChange={handleNameChange(setFirstName)}
                  required
                  disabled={loading}
                  className={inputClass}
                  placeholder="First Name"
                />

                <input
                  type="text"
                  value={lastName}
                  onChange={handleNameChange(setLastName)}
                  required
                  disabled={loading}
                  className={inputClass}
                  placeholder="Last Name"
                />
              </div>
            </div>

            <div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                className={inputClass}
                placeholder="Email address"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                What is your favorite color?
              </label>
              <input
                type="text"
                value={favoriteColorAnswer}
                onChange={(e) => setFavoriteColorAnswer(e.target.value)}
                disabled={loading}
                className={inputClass}
                placeholder="Enter your answer"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                What is the name of your pet?
              </label>
              <input
                type="text"
                value={petNameAnswer}
                onChange={(e) => setPetNameAnswer(e.target.value)}
                disabled={loading}
                className={inputClass}
                placeholder="Enter your answer"
              />
            </div>

            {errorMsg && (
              <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200">
                <p className="text-red-700 text-sm text-center font-medium">
                  {errorMsg}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 text-white py-3.5 rounded-xl font-bold text-base hover:bg-orange-600 transition-colors shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Continue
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

      {/* Right Side */}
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