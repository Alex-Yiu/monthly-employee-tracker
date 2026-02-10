// src/Components/CalendarCell.jsx
import React from "react";
import { format } from "date-fns";
import { IconNote } from "@tabler/icons-react";

export default function CalendarCell({ date, entries = [], filterStatus = "all", onClick, onDelete, onEdit }) {
  const dayNumber = format(date, "d");
  const today = new Date();
  const isCurrentDay = format(date, "yyyy-MM-dd") === format(today, "yyyy-MM-dd");

  const handleCellClick = () => {
    // Only trigger if onClick is provided (admin mode)
    if (typeof onClick === "function") {
      onClick();
    }
  };

  const handleEditClick = (entry, index, e) => {
    e.stopPropagation();
    // Only trigger if onEdit is a function (admin mode)
    if (typeof onEdit === "function") {
      onEdit(entry, index);
    }
  };

  const handleDeleteClick = (index, e) => {
    e.stopPropagation();
    // Only trigger if onDelete is a function (admin mode)
    if (typeof onDelete === "function") {
      onDelete(index);
    }
  };

  return (
    <div
      onClick={handleCellClick}
      className={`
        border-b border-r border-gray-100 min-h-35 p-2 cursor-pointer
        hover:bg-gray-50 transition-colors
        ${isCurrentDay ? "bg-orange-50" : ""}
      `}
    >
      <div className={`text-right text-sm font-medium ${isCurrentDay ? "text-orange-700" : "text-gray-700"}`}>
        {dayNumber}
      </div>

      <div className="mt-1 space-y-1">
        {entries.map((entry, index) => {
          const isMatching = filterStatus === "all" || entry.status === filterStatus;

          return (
            <div
              key={entry.id || index}
              onClick={(e) => handleEditClick(entry, index, e)}
              className={`
                relative flex items-center gap-2 px-2.5 py-1.5 rounded text-white text-sm truncate cursor-pointer
                transition-all duration-200
                ${isMatching 
                  ? "opacity-100 hover:opacity-90" 
                  : "opacity-30 saturate-0 grayscale hover:opacity-50"}
              `}
              style={{ backgroundColor: entry.color }}
            >
              {entry.remarks && entry.remarks.trim() !== "" && (
                <IconNote size={16} stroke={2} className="shrink-0" />
              )}

              <span className="truncate flex-1">{entry.name}</span>

              {/* Only show delete button if onDelete is available (admin) */}
              {typeof onDelete === "function" && (
                <button
                  onClick={(e) => handleDeleteClick(index, e)}
                  className={`
                    text-white hover:text-red-200
                    text-xl font-bold leading-none
                    w-6 h-6 flex items-center justify-center
                    rounded-full hover:bg-red-500/30
                    transition-all duration-150
                    cursor-pointer
                  `}
                  title="Remove entry"
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}