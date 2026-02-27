import React, { useMemo, useState } from "react";
import { format } from "date-fns";
import {
  IconNote,
  IconCalendarEvent,
  IconX,
  IconAlertTriangle, // ✅ changed
} from "@tabler/icons-react";

export default function CalendarCell({
  date,
  entries = [],
  holidays = [],
  alerts = [],
  filterStatus = "all",
  onClick,
  onDelete,
  onEdit,
}) {
  const dayNumber = format(date, "d");
  const today = new Date();
  const isCurrentDay = format(date, "yyyy-MM-dd") === format(today, "yyyy-MM-dd");

  const [showHolidays, setShowHolidays] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);

  const hasHolidays = holidays.length > 0;
  const hasAlerts = alerts.length > 0;

  const plannedLeaves = useMemo(
    () => entries.filter((e) => e.status === "planned_forced_leave"),
    [entries]
  );

  /**
   * ✅ Normal entries (exclude planned_forced_leave)
   * ✅ IMPORTANT: attach original index so edit/delete still works after sorting
   */
  const normalEntriesWithIndex = useMemo(() => {
    return entries
      .map((e, idx) => ({ ...e, __originalIndex: idx }))
      .filter((e) => e.status !== "planned_forced_leave");
  }, [entries]);

  /**
   * ✅ SORT FOR UI ONLY:
   * - Put "on_duty" entries at the top
   * - Keep everything else in original order
   */
  const sortedNormalEntries = useMemo(() => {
    const PRIORITY_STATUS = "on_duty";

    return [...normalEntriesWithIndex].sort((a, b) => {
      const aPri = a.status === PRIORITY_STATUS ? 0 : 1;
      const bPri = b.status === PRIORITY_STATUS ? 0 : 1;

      if (aPri !== bPri) return aPri - bPri;

      // Stable order inside same group
      return a.__originalIndex - b.__originalIndex;
    });
  }, [normalEntriesWithIndex]);

  // ✅ Used only for empty-state checks (holiday/alert available messages)
  const filteredEntries = useMemo(() => {
    if (filterStatus === "all") return sortedNormalEntries;
    return sortedNormalEntries.filter((e) => e.status === filterStatus);
  }, [sortedNormalEntries, filterStatus]);

  const handleCellClick = () => {
    if (typeof onClick === "function") onClick();
  };

  const handleEditClick = (entry, index, e) => {
    e.stopPropagation();
    if (typeof onEdit === "function") onEdit(entry, index);
  };

  const handleDeleteClick = (index, e) => {
    e.stopPropagation();
    if (typeof onDelete === "function") onDelete(index);
  };

  const toggleHolidayView = (e) => {
    e.stopPropagation();
    setShowAlerts(false);
    setShowHolidays((v) => !v);
  };

  const toggleAlertView = (e) => {
    e.stopPropagation();
    setShowHolidays(false);
    setShowAlerts((v) => !v);
  };

  const alertType = alerts?.[0]?.type; // 'blue' | 'red'
  const alertColor = alertType === "red" ? "#E64444" : "#4196E4";
  const alertBgSoft =
    alertType === "red"
      ? "bg-[#E64444]/10 border-[#E64444]/20 text-[#B91C1C]"
      : "bg-[#4196E4]/10 border-[#4196E4]/20 text-[#1D4ED8]";

  // ✅ PL pill style (matches your screenshot)
  const plPillStyle = {
    backgroundColor: "#F8E8E8",
    borderColor: "#FFA8A8",
    color: "#000000",
  };

  return (
    <div
      onClick={handleCellClick}
      className={`
        border-b border-r border-gray-100 min-h-35 p-2 cursor-pointer
        hover:bg-gray-50 transition-colors relative
        ${isCurrentDay ? "bg-orange-50" : ""}
      `}
    >
      <div className="flex items-start justify-between gap-2">
        <div className={`text-right text-sm font-medium ${isCurrentDay ? "text-orange-700" : "text-gray-700"}`}>
          {dayNumber}
        </div>

        <div className="flex items-center gap-2">
          {hasAlerts && (
            <button
              type="button"
              onClick={toggleAlertView}
              className={`
                flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold
                border transition-colors
                ${showAlerts ? "text-white" : "bg-white"}
              `}
              style={{
                borderColor: `${alertColor}66`,
                backgroundColor: showAlerts ? alertColor : "white",
                color: showAlerts ? "white" : alertColor,
              }}
              title="View alert"
            >
              <IconAlertTriangle size={14} />
              1
            </button>
          )}

          {hasHolidays && (
            <button
              type="button"
              onClick={toggleHolidayView}
              className={`
                flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold
                border transition-colors
                ${
                  showHolidays
                    ? "bg-[#F28920] text-white border-[#F28920]"
                    : "bg-white text-[#F28920] border-[#F28920]/40 hover:border-[#F28920]"
                }
              `}
              title="View holidays"
            >
              <IconCalendarEvent size={14} />
              {holidays.length}
            </button>
          )}
        </div>
      </div>

      <div className="mt-2 space-y-1">
        {showAlerts ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-700">Alert</p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowAlerts(false);
                }}
                className="p-1 rounded hover:bg-gray-100"
                title="Close alert view"
              >
                <IconX size={14} />
              </button>
            </div>

            {alerts.map((a) => (
              <div
                key={a.id}
                className={`px-2 py-1 rounded-md text-xs border truncate ${alertBgSoft}`}
                title={a.remarks || (a.type === "red" ? "Red alert" : "Blue alert")}
              >
                <span className="font-semibold mr-2">{a.type === "red" ? "Red" : "Blue"}</span>
                {a.remarks || "—"}
              </div>
            ))}
          </div>
        ) : showHolidays ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-700">Holidays</p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowHolidays(false);
                }}
                className="p-1 rounded hover:bg-gray-100"
                title="Close holiday view"
              >
                <IconX size={14} />
              </button>
            </div>

            {holidays.map((h) => (
              <div
                key={h.id}
                className="px-2 py-1 rounded-md text-xs bg-[#F28920]/10 text-[#B45309] border border-[#F28920]/20 truncate"
                title={h.name}
              >
                {h.name}
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* ✅ PL pills always shown (independent of filter) */}
            {plannedLeaves.map((pl) => (
              <div
                key={`pl-${pl.id}`}
                className="px-2.5 py-1.5 rounded-full border text-sm truncate"
                style={plPillStyle}
                title={pl.remarks || "Planned Forced Leave"}
              >
                <span className="font-semibold">FL:</span>{" "}
                <span className="font-normal">{pl.name}</span>
              </div>
            ))}

            {/* ✅ Normal entries (sorted for UI: on_duty first) */}
            {sortedNormalEntries.map((entry) => {
              const originalIndex = entry.__originalIndex;
              const isMatching = filterStatus === "all" || entry.status === filterStatus;

              return (
                <div
                  key={entry.id || originalIndex}
                  onClick={(e) => handleEditClick(entry, originalIndex, e)}
                  className={`
                    relative flex items-center gap-2 px-2.5 py-1.5 rounded text-white text-sm truncate cursor-pointer
                    transition-all duration-200
                    ${isMatching ? "opacity-100 hover:opacity-90" : "opacity-30 saturate-0 grayscale hover:opacity-50"}
                  `}
                  style={{ backgroundColor: entry.color }}
                >
                  {entry.remarks && entry.remarks.trim() !== "" && (
                    <IconNote size={16} stroke={2} className="shrink-0" />
                  )}

                  <span className="truncate flex-1">{entry.name}</span>

                  {typeof onDelete === "function" && (
                    <button
                      onClick={(e) => handleDeleteClick(originalIndex, e)}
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

            {filteredEntries.length === 0 && hasHolidays && (
              <p className="text-[11px] text-gray-400 italic mt-1">Holiday available</p>
            )}

            {filteredEntries.length === 0 && hasAlerts && (
              <p className="text-[11px] text-gray-400 italic mt-1">Alert available</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}