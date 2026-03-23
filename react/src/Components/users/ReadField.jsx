import React from "react";

export default function ReadField({ value, capitalize = false }) {
  return (
    <div
      className={`flex min-h-12 items-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 ${
        capitalize ? "capitalize" : ""
      }`}
    >
      {value || "—"}
    </div>
  );
}