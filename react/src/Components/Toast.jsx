// src/Components/Toast.jsx
import React, { useEffect } from "react";

export default function Toast({
  type = "success",
  message,
  onClose,
  duration = 2500,
}) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => onClose?.(), duration);
    return () => clearTimeout(t);
  }, [message, duration, onClose]);

  if (!message) return null;

  const isSuccess = type === "success";

  return (
    <div
      className="
        fixed top-4 left-1/2 -translate-x-1/2 z-100
        w-[calc(100%-1.5rem)] sm:w-auto sm:min-w-90
        max-w-[92vw] sm:max-w-lg
        rounded-2xl shadow-2xl
        animate-in slide-in-from-top fade-in duration-300
      "
      role="status"
      aria-live="polite"
    >
      <div
        className={`
          flex items-start sm:items-center gap-3
          px-4 py-4 sm:px-5
          ${isSuccess ? "bg-green-600" : "bg-red-600"} text-white
          rounded-2xl
        `}
      >
        <img
          src={isSuccess ? "/check.svg" : "/x.svg"}
          alt={isSuccess ? "Success" : "Error"}
          className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 mt-0.5 sm:mt-0"
        />

        <p className="flex-1 text-sm sm:text-base font-medium leading-6 wrap-break-word pr-1">
          {message}
        </p>

        <button
          onClick={onClose}
          className="
            shrink-0 self-start sm:self-center
            ml-1 rounded-lg px-2 py-1
            opacity-90 hover:opacity-100 hover:bg-white/10
            transition
          "
          aria-label="Close"
        >
          ✕
        </button>
      </div>
    </div>
  );
}