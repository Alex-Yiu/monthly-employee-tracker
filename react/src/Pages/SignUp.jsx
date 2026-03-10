// src/Pages/SignUp.jsx
import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IconEye, IconEyeOff } from "@tabler/icons-react";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";

export default function SignUp() {
  const [step, setStep] = useState(1);

  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [suffix, setSuffix] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [favoriteColorAnswer, setFavoriteColorAnswer] = useState("");
  const [petNameAnswer, setPetNameAnswer] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const [strength, setStrength] = useState("");
  const [strengthColor, setStrengthColor] = useState("gray");

  const [matchMessage, setMatchMessage] = useState("");
  const [matchColor, setMatchColor] = useState("gray");

  const calculatePasswordStrength = (pwd) => {
    if (!pwd) {
      setStrength("");
      setStrengthColor("gray");
      return;
    }

    let score = 0;
    if (pwd.length >= 10) score += 2;
    else if (pwd.length >= 8) score += 1;
    if (/[a-z]/.test(pwd)) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) score += 1;

    if (score >= 5) {
      setStrength("Strong");
      setStrengthColor("green");
    } else if (score >= 3) {
      setStrength("Medium");
      setStrengthColor("orange");
    } else {
      setStrength("Weak");
      setStrengthColor("red");
    }
  };

  const checkPasswordMatch = (confirm) => {
    if (!confirm) {
      setMatchMessage("");
      setMatchColor("gray");
      return;
    }

    if (confirm === password) {
      setMatchMessage("Passwords match");
      setMatchColor("green");
    } else {
      setMatchMessage("Passwords do not match");
      setMatchColor("red");
    }
  };

  const handlePasswordChange = (e) => {
    const newPwd = e.target.value;
    setPassword(newPwd);
    calculatePasswordStrength(newPwd);
    checkPasswordMatch(confirmPassword);
  };

  const handleConfirmPasswordChange = (e) => {
    const confirm = e.target.value;
    setConfirmPassword(confirm);
    checkPasswordMatch(confirm);
  };

  const handleNameChange = (setter) => (e) => {
    const value = e.target.value;
    if (/^[a-zA-Z\s\-']*$/.test(value)) {
      setter(value);
    }
  };

  const handleSuffixChange = (e) => {
    const value = e.target.value;
    if (/^[a-zA-Z0-9\s\-'.]*$/.test(value)) {
      setSuffix(value);
    }
  };

  const buildFullName = () => {
    const parts = [
      firstName?.trim(),
      middleName?.trim(),
      lastName?.trim(),
      suffix?.trim(),
    ].filter(Boolean);
    return parts.join(" ");
  };

  const validateStepOne = () => {
    setErrorMsg("");

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMsg("First Name and Last Name are required.");
      return false;
    }

    if (!email.trim()) {
      setErrorMsg("Email is required.");
      return false;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return false;
    }

    if (strength !== "Strong") {
      setErrorMsg(
        "Please use a strong password (at least 10 characters, upper/lowercase, numbers, symbols)."
      );
      return false;
    }

    return true;
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (validateStepOne()) {
      setStep(2);
      setErrorMsg("");
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    if (!favoriteColorAnswer.trim() || !petNameAnswer.trim()) {
      setErrorMsg("Please answer both recovery questions.");
      setLoading(false);
      return;
    }

    try {
      const response = await api.post("/register", {
        first_name: firstName.trim(),
        middle_name: middleName.trim() || null,
        last_name: lastName.trim(),
        suffix: suffix.trim() || null,
        name: buildFullName(),
        email: email.trim(),
        password,
        password_confirmation: confirmPassword,
        favorite_color_answer: favoriteColorAnswer.trim(),
        pet_name_answer: petNameAnswer.trim(),
      });

      const token = response.data?.token;
      const rawUser = response.data?.user;

      if (!token || !rawUser) {
        throw new Error("Missing token/user in register response.");
      }

      const userData = { ...rawUser, role: rawUser.role || "employee" };
      login(userData, token);

      setSuccessMsg("Account created successfully! Logging you in...");
      setTimeout(() => navigate("/dashboard"), 2000);
    } catch (err) {
      console.error("Signup failed:", err.response?.data || err.message);

      let msg = "Signup failed. Please try again.";

      if (err instanceof Error && !err.response) msg = err.message;

      if (err.response?.data?.errors) {
        const errors = err.response.data.errors;
        if (errors.email) msg = errors.email[0];
        else if (errors.password) msg = errors.password[0];
        else if (errors.first_name) msg = errors.first_name[0];
        else if (errors.last_name) msg = errors.last_name[0];
        else if (errors.middle_name) msg = errors.middle_name[0];
        else if (errors.suffix) msg = errors.suffix[0];
        else if (errors.favorite_color_answer) msg = errors.favorite_color_answer[0];
        else if (errors.pet_name_answer) msg = errors.pet_name_answer[0];
      } else if (err.response?.data?.message) {
        msg = err.response.data.message;
      }

      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full px-5 py-3.5 border border-gray-300 rounded-[12px] focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all bg-[#F5F7F9] text-sm disabled:opacity-60 disabled:cursor-not-allowed placeholder:text-gray-500 shadow-none";

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white overflow-hidden relative">
      {loading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <span className="loader" />
            <p className="text-white text-lg font-medium">Creating account...</p>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-8 py-4 bg-green-600 text-white rounded-xl shadow-2xl max-w-lg text-center font-medium">
          <img src="/check.svg" alt="Success" className="w-7 h-7" />
          <p>{successMsg}</p>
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
              Create your account
            </h1>
            <p className="text-base text-gray-600">
              Step {step} of 2
            </p>
          </div>

          {step === 1 ? (
            <form onSubmit={handleNext} className="space-y-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-800">Personal and account details</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={firstName}
                  onChange={handleNameChange(setFirstName)}
                  required
                  disabled={loading}
                  className={inputClass}
                  placeholder="First Name *"
                />

                <input
                  type="text"
                  value={middleName}
                  onChange={handleNameChange(setMiddleName)}
                  disabled={loading}
                  className={inputClass}
                  placeholder="Middle Name (Optional)"
                />

                <input
                  type="text"
                  value={lastName}
                  onChange={handleNameChange(setLastName)}
                  required
                  disabled={loading}
                  className={inputClass}
                  placeholder="Last Name *"
                />

                <input
                  type="text"
                  value={suffix}
                  onChange={handleSuffixChange}
                  disabled={loading}
                  className={inputClass}
                  placeholder="Suffix (Optional) e.g., Jr., III"
                />
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-800 mb-2">Account details</p>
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
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={handlePasswordChange}
                    required
                    disabled={loading}
                    className={`${inputClass} pr-14`}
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

                {password && (
                  <div className="mt-2">
                    <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          strengthColor === "red"
                            ? "bg-red-500 w-1/3"
                            : strengthColor === "orange"
                            ? "bg-orange-500 w-2/3"
                            : "bg-green-500 w-full"
                        }`}
                      />
                    </div>
                    <p
                      className={`text-sm mt-1 font-medium ${
                        strengthColor === "red"
                          ? "text-red-600"
                          : strengthColor === "orange"
                          ? "text-orange-600"
                          : "text-green-600"
                      }`}
                    >
                      Password strength: {strength || "—"}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={handleConfirmPasswordChange}
                    required
                    disabled={loading}
                    className={`${inputClass} pr-14`}
                    placeholder="Confirm Password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={loading}
                    className="absolute inset-y-0 right-5 flex items-center text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
                  >
                    {showConfirmPassword ? <IconEyeOff size={20} /> : <IconEye size={20} />}
                  </button>
                </div>

                {confirmPassword && (
                  <p
                    className={`text-sm mt-2 font-medium ${
                      matchColor === "green" ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {matchMessage}
                  </p>
                )}
              </div>

              {errorMsg && (
                <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200">
                  <p className="text-red-700 text-sm text-center font-medium">{errorMsg}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-orange-500 text-white py-3.5 rounded-xl font-bold text-base hover:bg-orange-600 transition-colors shadow-lg disabled:opacity-60 disabled:cursor-not-allowed mt-2"
              >
                Next
              </button>

              <div className="mt-6 text-center text-gray-600 text-sm">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="text-orange-600 font-bold hover:text-orange-800 transition-colors"
                >
                  Login
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="space-y-5">
              <div>
                <p className="text-sm font-semibold text-gray-800 mb-2">
                  Account recovery setup
                </p>
                <p className="text-sm text-gray-600 mb-4">
                  Answer these questions so you can recover your account later.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  What is your favorite color?
                </label>
                <input
                  type="text"
                  value={favoriteColorAnswer}
                  onChange={(e) => setFavoriteColorAnswer(e.target.value)}
                  required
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
                  required
                  disabled={loading}
                  className={inputClass}
                  placeholder="Enter your answer"
                />
              </div>

              {errorMsg && (
                <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200">
                  <p className="text-red-700 text-sm text-center font-medium">{errorMsg}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={loading}
                  className="w-1/2 border border-gray-300 text-gray-700 py-3.5 rounded-xl font-bold text-base hover:bg-gray-50 transition-colors"
                >
                  Back
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-1/2 bg-orange-500 text-white py-3.5 rounded-xl font-bold text-base hover:bg-orange-600 transition-colors shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Create Account
                </button>
              </div>

              <div className="mt-6 text-center text-gray-600 text-sm">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="text-orange-600 font-bold hover:text-orange-800 transition-colors"
                >
                  Login
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>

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