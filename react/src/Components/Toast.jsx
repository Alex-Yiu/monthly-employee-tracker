// src/Components/Toast.jsx
import React, { useEffect } from "react";

export default function Toast({ type = "success", message, onClose, duration = 2500 }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => onClose?.(), duration);
    return () => clearTimeout(t);
  }, [message, duration, onClose]);

  if (!message) return null;

  const isSuccess = type === "success";

  return (
    <div
      className={`
        fixed top-6 left-1/2 -translate-x-1/2 z-50
        flex items-center gap-3 px-8 py-4
        ${isSuccess ? "bg-green-600" : "bg-red-600"} text-white
        rounded-xl shadow-2xl
        animate-in slide-in-from-top fade-in duration-500
        max-w-lg
      `}
      role="status"
      aria-live="polite"
    >
      <img
        src={isSuccess ? "/check.svg" : "/x.svg"}
        alt={isSuccess ? "Success" : "Error"}
        className="w-7 h-7"
      />
      <p className="font-medium text-center">{message}</p>

      <button
        onClick={onClose}
        className="ml-2 opacity-90 hover:opacity-100 transition"
        aria-label="Close"
      >
        ✕
      </button>
    </div>
  );
}
