// src/Components/DatePickerPopover.jsx
import React, { useState } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths, isSameDay, isSameMonth, setYear } from "date-fns";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const YEARS = Array.from({ length: 7 }, (_, i) => 2024 + i); // 2024 to 2030

export default function DatePickerPopover({ selectedDate, onDateSelect, onClose }) {
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(selectedDate || new Date()));
  const [showYearPicker, setShowYearPicker] = useState(false);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const firstDayWeekday = getDay(monthStart);
  const emptyCells = Array(firstDayWeekday).fill(null);

  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  const handleYearSelect = (year) => {
    const newDate = setYear(currentMonth, year);
    setCurrentMonth(startOfMonth(newDate));
    setShowYearPicker(false);
  };

  return (
    <div className="absolute right-0 top-full mt-2 z-50 w-80 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden">
      {/* Header: Month/Year clickable + chevron icons */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
        <button
          onClick={prevMonth}
          className="p-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors"
        >
          <IconChevronLeft size={20} stroke={2} />
        </button>

        <button
          onClick={() => setShowYearPicker(!showYearPicker)}
          className="
            text-lg font-semibold text-gray-900 
            hover:text-[#F28920] transition-colors 
            px-4 py-1.5 rounded-lg hover:bg-gray-100
          "
        >
          {format(currentMonth, "MMMM yyyy")}
        </button>

        <button
          onClick={nextMonth}
          className="p-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors"
        >
          <IconChevronRight size={20} stroke={2} />
        </button>
      </div>

      {/* Year Picker */}
      {showYearPicker ? (
        <div className="p-4 bg-white grid grid-cols-3 gap-2">
          {YEARS.map(year => (
            <button
              key={year}
              onClick={() => handleYearSelect(year)}
              className={`
                py-3 px-4 text-center rounded-lg text-sm font-medium
                transition-colors
                ${currentMonth.getFullYear() === year 
                  ? "bg-[#F28920] text-white shadow-md" 
                  : "hover:bg-gray-100 text-gray-700"}
              `}
            >
              {year}
            </button>
          ))}
        </div>
      ) : (
        <>
          {/* Weekdays */}
          <div className="grid grid-cols-7 text-center text-xs font-medium text-gray-500 py-2 bg-gray-50">
            {WEEKDAYS.map(day => (
              <div key={day}>{day}</div>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-1 p-3">
            {emptyCells.map((_, i) => <div key={`empty-${i}`} />)}

            {days.map(day => {
              const isSelected = selectedDate && isSameDay(day, selectedDate);
              const isCurrentMonthDay = isSameMonth(day, currentMonth);

              return (
                <button
                  key={day.toISOString()}
                  onClick={() => {
                    onDateSelect(day);
                    onClose();
                  }}
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center text-sm
                    transition-all
                    ${isSelected 
                      ? "bg-[#F28920] text-white font-bold shadow-md" 
                      : isCurrentMonthDay 
                        ? "hover:bg-orange-50 text-gray-900 hover:text-[#F28920]" 
                        : "text-gray-400 hover:bg-gray-50"}
                  `}
                >
                  {format(day, "d")}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Footer */}
      <div className="flex justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
        <button
          onClick={() => {
            onDateSelect(new Date());
            onClose();
          }}
          className="text-[#F28920] hover:text-[#E07A1A] font-medium transition-colors"
        >
          Today
        </button>

        <button
          onClick={onClose}
          className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}