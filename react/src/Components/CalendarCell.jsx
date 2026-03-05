import React, { useMemo, useState } from "react";
import { format } from "date-fns";
import {
  IconNote,
  IconCalendarEvent,
  IconX,
  IconAlertTriangle,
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

  // ✅ NEW: parent provides this so we don't new Date() in every cell render
  todayKey,
}) {
  const dayNumber = format(date, "d");
  const dateKey = format(date, "yyyy-MM-dd");
  const isCurrentDay = todayKey ? dateKey === todayKey : false;

  const [showHolidays, setShowHolidays] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);

  const hasHolidays = holidays.length > 0;
  const hasAlerts = alerts.length > 0;

  // ✅ planned leaves (no heavy copies)
  const plannedLeaves = useMemo(() => {
    if (!entries?.length) return [];
    return entries.filter((e) => e.status === "planned_forced_leave");
  }, [entries]);

  /**
   * ✅ Normal entries (exclude planned_forced_leave)
   * ✅ Keep original index for edit/delete even after sort
   */
  const sortedNormalEntries = useMemo(() => {
    if (!entries?.length) return [];

    const PRIORITY_STATUS = "on_duty";

    // build list WITHOUT spreading/cloning each entry object
    const normals = [];
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (e?.status !== "planned_forced_leave") {
        normals.push({ e, idx: i });
      }
    }

    // sort: on_duty first, stable inside groups
    normals.sort((a, b) => {
      const aPri = a.e.status === PRIORITY_STATUS ? 0 : 1;
      const bPri = b.e.status === PRIORITY_STATUS ? 0 : 1;
      if (aPri !== bPri) return aPri - bPri;
      return a.idx - b.idx;
    });

    return normals;
  }, [entries]);

  // used only for empty state labels
  const filteredEntries = useMemo(() => {
    if (filterStatus === "all") return sortedNormalEntries;
    return sortedNormalEntries.filter((x) => x.e.status === filterStatus);
  }, [sortedNormalEntries, filterStatus]);

  const handleCellClick = () => {
    if (typeof onClick === "function") onClick();
  };

  const handleEditClick = (entry, index, ev) => {
    ev.stopPropagation();
    if (typeof onEdit === "function") onEdit(entry, index);
  };

  const handleDeleteClick = (index, ev) => {
    ev.stopPropagation();
    if (typeof onDelete === "function") onDelete(index);
  };

  const toggleHolidayView = (ev) => {
    ev.stopPropagation();
    setShowAlerts(false);
    setShowHolidays((v) => !v);
  };

  const toggleAlertView = (ev) => {
    ev.stopPropagation();
    setShowHolidays(false);
    setShowAlerts((v) => !v);
  };

  const alertType = alerts?.[0]?.type; // 'blue' | 'red'
  const alertColor = alertType === "red" ? "#E64444" : "#4196E4";
  const alertBgSoft =
    alertType === "red"
      ? "bg-[#E64444]/10 border-[#E64444]/20 text-[#B91C1C]"
      : "bg-[#4196E4]/10 border-[#4196E4]/20 text-[#1D4ED8]";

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
                onClick={(ev) => {
                  ev.stopPropagation();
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
                onClick={(ev) => {
                  ev.stopPropagation();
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
            {/* ✅ PL pills always visible */}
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

            {/* ✅ Normal entries */}
            {sortedNormalEntries.map(({ e: entry, idx }) => {
              const isMatching = filterStatus === "all" || entry.status === filterStatus;

              return (
                <div
                  key={entry.id || idx}
                  onClick={(ev) => handleEditClick(entry, idx, ev)}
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
                      onClick={(ev) => handleDeleteClick(idx, ev)}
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