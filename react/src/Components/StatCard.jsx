// src/Components/StatCard.jsx
import React, { useEffect } from "react";
import {
  IconDoorExit,
  IconPerspectiveOff,
  IconUserOff,
  IconDotsVertical,
} from "@tabler/icons-react"; // Add this useEffect anywhere in the component (after the auth check)

import useCountUp from "../hooks/useCountUp";

export default function StatCard({ icon: Icon, value, label, bgHex, textHex }) {
  // Convert value to number and animate from 0
  const animatedValue = useCountUp(Number(value), 1800);

  return (
    <div
      className={`
        rounded-xl p-5 sm:p-6 border border-gray-100/80 shadow-sm
        transition-all duration-200 hover:shadow-md hover:scale-[1.02]
      `}
      style={{ backgroundColor: bgHex }}
    >
      <div className="flex items-start justify-between mb-4">
        {/* Icon container */}
        <div
          className="w-12 h-12 flex items-center justify-center rounded-lg"
          style={{ backgroundColor: `${textHex}1A` }} // ← restored original colored background with 10% opacity
        >
          <Icon size={28} stroke={2} style={{ color: textHex }} />
        </div>

        {/* Ellipsis */}
        <button className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded hover:bg-gray-100/80">
          <IconDotsVertical size={20} stroke={2} />
        </button>
      </div>

      {/* Centered number + label block */}
      <div className="text-center">
        <div
          className={`
            text-5xl sm:text-6xl font-akira font-bold tracking-tight
          `}
          style={{ color: textHex }}
        >
          {animatedValue}
        </div>

        <p
          className="text-sm mt-1.5 font-medium"
          style={{ color: textHex }}
        >
          {label}
        </p>
      </div>
    </div>
  );
}
