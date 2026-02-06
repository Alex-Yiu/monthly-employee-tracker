// src/Pages/Tracker.jsx
import React, { useState, useEffect } from "react";
import Navbar from "../Components/Navbar";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameMonth } from "date-fns";
import AddEntryModal from "../Modals/AddEntryModal";
import ConfirmationModal from "../Modals/Confirmation";
import CalendarCell from "../Components/CalendarCell";
import {
  IconChevronLeft,
  IconChevronRight
} from "@tabler/icons-react";
import api from "../api/axios";

const STATUS_OPTIONS = [
  { label: "On duty", color: "#4CAF50" },
  { label: "Compensatory time off (CTO)", color: "#016630" },
  { label: "On leave", color: "#E64444" },
  { label: "Auto-Offset", color: "#4196E4" },
  { label: "On leave (not filed)", color: "#FBBE80" },
  { label: "Auto-offset (not filed)", color: "#B4A7D6" },
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export default function Tracker() {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(today));
  const [entriesByDate, setEntriesByDate] = useState({});
  const [employees, setEmployees] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [entryToEdit, setEntryToEdit] = useState(null);
  const [editIndex, setEditIndex] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const res = await api.get("/employees");
        setEmployees(res.data);
      } catch (err) {
        console.error("Failed to fetch employees:", err);
      }
    };
    fetchEmployees();
  }, []);

  const fetchEntries = async () => {
    try {
      const monthStr = format(currentMonth, "yyyy-MM");
      const res = await api.get(`/calendar-entries?month=${monthStr}`);
      console.log(`Fetched entries for ${monthStr}:`, res.data);

      const normalized = {};
      if (Array.isArray(res.data)) {
        res.data.forEach(entry => {
          const key = entry.date;
          if (!normalized[key]) normalized[key] = [];
          normalized[key].push(entry);
        });
      } else if (typeof res.data === 'object') {
        Object.assign(normalized, res.data);
      }
      setEntriesByDate(normalized);
    } catch (err) {
      console.error("Failed to load entries:", err);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, [currentMonth]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const firstDayWeekday = getDay(monthStart);
  const emptyCells = Array(firstDayWeekday).fill(null);

  const handlePrevMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleToday = () => {
    setCurrentMonth(startOfMonth(today));
  };

  const isCurrentMonthToday = isSameMonth(currentMonth, today);

  const openModal = (date, entry = null, index = null) => {
    setSelectedDate(date);
    setEntryToEdit(entry);
    setEditIndex(index);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedDate(null);
    setEntryToEdit(null);
    setEditIndex(null);
  };

  const saveEntry = async (newEntriesOrEdited, editIndex = null) => {
    if (!selectedDate) return;
    const dateKey = format(selectedDate, "yyyy-MM-dd");

    try {
      const entriesToSend = Array.isArray(newEntriesOrEdited)
        ? newEntriesOrEdited
        : [newEntriesOrEdited];

      const savedEntries = [];

      for (const entry of entriesToSend) {
        if (!entry.employee_id) {
          throw new Error("Employee ID is required.");
        }

        const statusMap = {
          "#4CAF50": "on_duty",
          "#016630": "cto",
          "#E64444": "on_leave",
          "#4196E4": "auto_offset",
          "#FBBE80": "on_leave_not_filed",
          "#B4A7D6": "auto_offset_not_filed",
        };

        const formData = new FormData();
        formData.append('employee_id', entry.employee_id);
        formData.append('date', dateKey);
        formData.append('name', entry.name || "");
        formData.append('remarks', entry.remarks || "");
        formData.append('color', entry.color);
        formData.append('status', statusMap[entry.color] || "on_duty");

        // Handle attachment
        if (entry.attachment) {
          formData.append('attachment', entry.attachment);
        }
        if (entry.clear_attachment) {
          formData.append('clear_attachment', '1'); // Flag to remove attachment
        }

        let savedEntry;
        if (editIndex !== null && entry.id) {
          // Update (PUT) - important: use entry.id from modal
          const res = await api.put(`/calendar-entries/${entry.id}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          savedEntry = res.data;
        } else {
          // Create (POST)
          const res = await api.post('/calendar-entries', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          savedEntry = res.data;
        }

        savedEntries.push(savedEntry);
      }

      // Update local state optimistically
      setEntriesByDate(prev => {
        const dayEntries = [...(prev[dateKey] || [])];
        if (editIndex !== null) {
          dayEntries[editIndex] = savedEntries[0];
        } else {
          dayEntries.push(...savedEntries);
        }
        return { ...prev, [dateKey]: dayEntries };
      });

      // Re-fetch full month to sync
      await fetchEntries();

    } catch (err) {
      console.error("Save failed:", err);
      const errorMsg = err.response?.data?.message || err.message || "Failed to save entry.";
      alert(errorMsg);
    }

    closeModal();
  };

  const requestDelete = (dateKey, index) => {
    setDeleteTarget({ dateKey, index });
    setIsConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { dateKey, index } = deleteTarget;
    const entry = entriesByDate[dateKey]?.[index];

    if (entry?.id) {
      try {
        await api.delete(`/calendar-entries/${entry.id}`);
      } catch (err) {
        console.error("Delete failed:", err);
        alert("Could not delete entry.");
      }
    }

    setEntriesByDate(prev => {
      const dayEntries = [...(prev[dateKey] || [])];
      dayEntries.splice(index, 1);
      const newEntries = { ...prev };
      if (dayEntries.length === 0) {
        delete newEntries[dateKey];
      } else {
        newEntries[dateKey] = dayEntries;
      }
      return newEntries;
    });

    await fetchEntries();

    setIsConfirmOpen(false);
    setDeleteTarget(null);
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-white pt-20 md:pt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-b border-gray-200">
              <button
                onClick={handleToday}
                className={`
                  px-5 py-2 text-sm font-medium rounded-md transition-colors shadow-sm
                  ${isCurrentMonthToday
                    ? "bg-[#F28920] text-white hover:bg-[#E07A1A]"
                    : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"}
                `}
              >
                Today
              </button>
              <div className="flex items-center gap-2 sm:gap-4">
                <button
                  onClick={handlePrevMonth}
                  className="p-2 rounded-full hover:bg-gray-100 text-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-[#F28920]/50"
                  aria-label="Previous month"
                >
                  <IconChevronLeft size={24} stroke={2} />
                </button>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 min-w-55 text-center px-4 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                  {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                </h1>
                <button
                  onClick={handleNextMonth}
                  className="p-2 rounded-full hover:bg-gray-100 text-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-[#F28920]/50"
                  aria-label="Next month"
                >
                  <IconChevronRight size={24} stroke={2} />
                </button>
              </div>
              <select
                className="w-full sm:w-auto px-4 py-2 bg-gray-100 text-gray-800 rounded-md text-sm font-medium border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#F28920]/50 appearance-none cursor-pointer"
                defaultValue="Month"
              >
                <option>Month</option>
                <option>Week</option>
                <option>Day</option>
              </select>
            </div>

            <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
              {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(day => (
                <div key={day} className="py-4 text-center text-sm font-semibold text-gray-700 border-r border-gray-200 last:border-r-0">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {emptyCells.map((_, i) => (
                <div key={`empty-${i}`} className="border-b border-r border-gray-100 min-h-35" />
              ))}

              {days.map(day => {
                const dateKey = format(day, "yyyy-MM-dd");
                const dayEntries = entriesByDate[dateKey] || [];

                return (
                  <CalendarCell
                    key={dateKey}
                    date={day}
                    entries={dayEntries}
                    onClick={() => openModal(day)}
                    onDelete={(index) => requestDelete(dateKey, index)}
                    onEdit={(entry, index) => openModal(day, entry, index)}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <AddEntryModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onSave={saveEntry}
          selectedDate={selectedDate}
          entryToEdit={entryToEdit}
          editIndex={editIndex}
          employees={employees}
        />

        <ConfirmationModal
          isOpen={isConfirmOpen}
          onClose={() => {
            setIsConfirmOpen(false);
            setDeleteTarget(null);
          }}
          onConfirm={confirmDelete}
          title="Remove Employee Entry"
          message="Are you sure you want to remove this entry? This action cannot be undone."
          confirmText="Remove"
          cancelText="Cancel"
          confirmButtonClass="bg-red-600 hover:bg-red-700"
        />
      </div>
    </>
  );
}