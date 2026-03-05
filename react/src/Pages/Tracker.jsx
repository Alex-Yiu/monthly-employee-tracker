import React, { useState, useEffect, useContext, useCallback, useMemo, useRef } from "react";
import Navbar from "../Components/Navbar";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  isSameMonth,
} from "date-fns";
import AddEntryModal from "../Modals/AddEntryModal";
import ConfirmationModal from "../Modals/Confirmation";
import CalendarCell from "../Components/CalendarCell";
import { IconChevronLeft, IconChevronRight, IconFilter } from "@tabler/icons-react";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import { getDashboardFilter } from "../utils/dashboardFilterStorage";

const STATUS_OPTIONS = [
  { label: "On duty", color: "#7F4F24", value: "on_duty" },
  { label: "Compensatory time off (CTO)", color: "#016630", value: "cto" },
  { label: "On leave", color: "#E64444", value: "on_leave" },
  { label: "Auto-Offset", color: "#4196E4", value: "auto_offset" },
  { label: "On leave (not filed)", color: "#FBBE80", value: "on_leave_not_filed" },
  { label: "Auto-offset (not filed)", color: "#B4A7D6", value: "auto_offset_not_filed" },
];

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];

function normalizeByDateArray(arr) {
  const normalized = {};
  if (!Array.isArray(arr)) return normalized;
  for (const item of arr) {
    const key = item?.date;
    if (!key) continue;
    if (!normalized[key]) normalized[key] = [];
    normalized[key].push(item);
  }
  return normalized;
}

export default function Tracker() {
  const today = new Date();
  const todayKey = useMemo(() => format(today, "yyyy-MM-dd"), [today]);

  const initialMonth = useMemo(() => {
    const stored = getDashboardFilter();
    const year =
      stored?.year && Number.isInteger(stored.year) ? stored.year : today.getFullYear();

    const months =
      Array.isArray(stored?.months) && stored.months.length
        ? stored.months.filter((m) => Number.isInteger(m) && m >= 1 && m <= 12)
        : [today.getMonth() + 1];

    const latest = Math.max(...months);
    return startOfMonth(new Date(year, latest - 1, 1));
  }, [today]);

  const [currentMonth, setCurrentMonth] = useState(initialMonth);

  const [entriesByDate, setEntriesByDate] = useState({});
  const [holidaysByDate, setHolidaysByDate] = useState({});
  const [alertsByDate, setAlertsByDate] = useState({});

  const [employees, setEmployees] = useState([]);
  const employeesLoadedRef = useRef(false);

  const [selectedDate, setSelectedDate] = useState(null);
  const [entryToEdit, setEntryToEdit] = useState(null);
  const [editIndex, setEditIndex] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [filterStatus, setFilterStatus] = useState("all");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const { isAdmin, user, isEmployee } = useContext(AuthContext);

  // ✅ compute calendar grid once per month
  const monthStart = useMemo(() => startOfMonth(currentMonth), [currentMonth]);
  const monthEnd = useMemo(() => endOfMonth(currentMonth), [currentMonth]);
  const days = useMemo(() => eachDayOfInterval({ start: monthStart, end: monthEnd }), [monthStart, monthEnd]);
  const firstDayWeekday = useMemo(() => getDay(monthStart), [monthStart]);
  const emptyCells = useMemo(() => Array(firstDayWeekday).fill(null), [firstDayWeekday]);

  // ✅ abort controller for month fetching
  const fetchAbortRef = useRef(null);

  const fetchMonthData = useCallback(async () => {
    const monthStr = format(currentMonth, "yyyy-MM");

    // cancel previous in-flight month requests
    if (fetchAbortRef.current) {
      fetchAbortRef.current.abort();
    }
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    try {
      const [entriesRes, holidaysRes, alertsRes] = await Promise.all([
        api.get("/calendar-entries", { params: { month: monthStr }, signal: controller.signal }),
        api.get("/holidays", { params: { month: monthStr }, signal: controller.signal }),
        api.get("/alerts", { params: { month: monthStr }, signal: controller.signal }),
      ]);

      // if aborted, don't set state
      if (controller.signal.aborted) return;

      setEntriesByDate(normalizeByDateArray(entriesRes.data));
      setHolidaysByDate(normalizeByDateArray(holidaysRes.data));
      setAlertsByDate(normalizeByDateArray(alertsRes.data));
    } catch (err) {
      // ignore abort errors
      if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") return;
      if (err?.message?.includes("canceled")) return;
      console.error("Failed to load month data:", err);
    }
  }, [currentMonth]);

  useEffect(() => {
    fetchMonthData();
    return () => {
      if (fetchAbortRef.current) fetchAbortRef.current.abort();
    };
  }, [fetchMonthData]);

  // ✅ lazy-load employees only when needed (admin only + when opening modal)
  const ensureEmployeesLoaded = useCallback(async () => {
    if (!isAdmin) return;
    if (employeesLoadedRef.current) return;

    try {
      const res = await api.get("/employees");
      const cleanEmployees = (res.data || []).filter(
        (emp) => emp.id && emp.name && !emp.name.toLowerCase().includes("extra")
      );
      setEmployees(cleanEmployees);
      employeesLoadedRef.current = true;
    } catch (err) {
      console.error("Failed to fetch employees:", err);
    }
  }, [isAdmin]);

  const handlePrevMonth = () => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleToday = () => {
    setCurrentMonth(startOfMonth(today));
  };

  const isCurrentMonthToday = isSameMonth(currentMonth, today);

  const openModal = async (date, entry = null, index = null) => {
    setSelectedDate(date);
    setEntryToEdit(entry);
    setEditIndex(index);
    setIsModalOpen(true);

    // ✅ only admins need employees list for Entries tab
    await ensureEmployeesLoaded();
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedDate(null);
    setEntryToEdit(null);
    setEditIndex(null);
  };

  // ✅ save entry (admin only) – updates local state; no extra delayed fetch needed
  const saveEntry = async (newEntriesOrEdited, editIndex = null) => {
    if (!isAdmin) return;
    if (!selectedDate) return;

    const dateKey = format(selectedDate, "yyyy-MM-dd");

    try {
      const entriesToProcess = Array.isArray(newEntriesOrEdited)
        ? newEntriesOrEdited
        : [newEntriesOrEdited];

      const savedEntries = [];

      for (const entry of entriesToProcess) {
        if (!entry.employee_id) throw new Error("Employee ID is required.");

        const formData = new FormData();
        const isEditing = editIndex !== null && entry.id;
        if (isEditing) formData.append("_method", "PUT");

        formData.append("employee_id", entry.employee_id);
        formData.append("date", dateKey);
        formData.append("name", entry.name || "");
        formData.append("remarks", entry.remarks || "");
        formData.append("status", entry.status);
        formData.append("color", entry.color || "");

        const isLeaveStatus =
          entry.status === "on_leave" || entry.status === "on_leave_not_filed";

        if (isLeaveStatus) {
          formData.append("leave_type", entry.leave_type || "");
          if (entry.leave_type === "Others") {
            formData.append("leave_type_other", entry.leave_type_other || "");
          } else {
            formData.append("leave_type_other", "");
          }
        } else {
          formData.append("leave_type", "");
          formData.append("leave_type_other", "");
        }

        if (entry.attachment instanceof File) formData.append("attachment", entry.attachment);
        if (entry.clear_attachment) formData.append("clear_attachment", "1");

        let res;
        if (isEditing) {
          res = await api.post(`/calendar-entries/${entry.id}`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        } else {
          res = await api.post("/calendar-entries", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        }

        savedEntries.push(res.data);
      }

      setEntriesByDate((prev) => {
        const next = { ...prev };
        const dayEntries = [...(next[dateKey] || [])];

        if (editIndex !== null && savedEntries.length === 1) {
          dayEntries[editIndex] = savedEntries[0];
        } else {
          dayEntries.push(...savedEntries);
        }

        next[dateKey] = dayEntries;
        return next;
      });
    } catch (err) {
      console.error("Save failed:", {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
      });
      alert(err.response?.data?.message || err.message || "Failed to save entry.");
    }

    closeModal();
  };

  const requestDelete = (dateKey, index) => {
    if (!isAdmin) return;
    setDeleteTarget({ dateKey, index });
    setIsConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!isAdmin) return;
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

    setEntriesByDate((prev) => {
      const dayEntries = [...(prev[dateKey] || [])];
      dayEntries.splice(index, 1);
      const next = { ...prev };
      if (dayEntries.length === 0) delete next[dateKey];
      else next[dateKey] = dayEntries;
      return next;
    });

    setIsConfirmOpen(false);
    setDeleteTarget(null);
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-white pt-20 md:pt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-5 border-b border-gray-200">
              <button
                onClick={handleToday}
                className={`
                  px-6 py-2.5 text-sm font-semibold rounded-md transition-colors shadow-sm
                  ${isCurrentMonthToday
                    ? "bg-[#F28920] text-white hover:bg-[#E07A1A]"
                    : "bg-white border border-gray-300 text-gray-800 hover:bg-gray-50 hover:border-[#F28920]/50"}
                `}
              >
                Today
              </button>

              <div className="flex items-center gap-3 sm:gap-5">
                <button
                  onClick={handlePrevMonth}
                  className="p-2.5 rounded-md hover:bg-gray-100 text-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-[#F28920]/40"
                  aria-label="Previous month"
                >
                  <IconChevronLeft size={24} stroke={2} />
                </button>

                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 px-6 py-2 rounded-md bg-gray-50">
                  {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                </h1>

                <button
                  onClick={handleNextMonth}
                  className="p-2.5 rounded-md hover:bg-gray-100 text-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-[#F28920]/40"
                  aria-label="Next month"
                >
                  <IconChevronRight size={24} stroke={2} />
                </button>
              </div>

              <div className="relative min-w-55">
                <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className={`
                    w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium
                    bg-white border border-gray-300 rounded-md text-gray-800
                    hover:border-[#F28920]/60 hover:shadow-sm
                    focus:outline-none focus:ring-2 focus:ring-[#F28920]/30 focus:border-[#F28920]/50
                    transition-all duration-200
                    ${isDropdownOpen ? "border-[#F28920] shadow-md" : ""}
                  `}
                >
                  <div className="flex items-center gap-2">
                    <IconFilter size={18} className="text-[#F28920]" />
                    <span>
                      {filterStatus === "all"
                        ? "All Statuses"
                        : STATUS_OPTIONS.find((opt) => opt.value === filterStatus)?.label || "All Statuses"}
                    </span>
                  </div>
                  <svg
                    className={`w-4 h-4 text-gray-600 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)} />
                    <div className="absolute right-0 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg z-50">
                      <div className="py-1">
                        <button
                          onClick={() => {
                            setFilterStatus("all");
                            setIsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between ${
                            filterStatus === "all"
                              ? "bg-[#F28920]/10 text-[#F28920] font-medium"
                              : "text-gray-800 hover:bg-gray-50"
                          }`}
                        >
                          All Statuses
                          {filterStatus === "all" && <span className="text-[#F28920]">✓</span>}
                        </button>

                        {STATUS_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            onClick={() => {
                              setFilterStatus(opt.value);
                              setIsDropdownOpen(false);
                            }}
                            className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between ${
                              filterStatus === opt.value
                                ? "bg-[#F28920]/10 text-[#F28920] font-medium"
                                : "text-gray-800 hover:bg-gray-50"
                            }`}
                          >
                            {opt.label}
                            {filterStatus === opt.value && <span className="text-[#F28920]">✓</span>}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
              {["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map((day) => (
                <div
                  key={day}
                  className="py-5 text-center text-sm font-semibold text-gray-700 border-r border-gray-200 last:border-r-0"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {emptyCells.map((_, i) => (
                <div key={`empty-${i}`} className="border-b border-r border-gray-100 min-h-36" />
              ))}

              {days.map((day) => {
                const dateKey = format(day, "yyyy-MM-dd");
                const dayEntries = entriesByDate[dateKey] || [];
                const dayHolidays = holidaysByDate[dateKey] || [];
                const dayAlerts = alertsByDate[dateKey] || [];

                return (
                  <CalendarCell
                    key={dateKey}
                    date={day}
                    entries={dayEntries}
                    holidays={dayHolidays}
                    alerts={dayAlerts}
                    filterStatus={filterStatus}
                    todayKey={todayKey}
                    onClick={() => openModal(day)}
                    onDelete={isAdmin ? (index) => requestDelete(dateKey, index) : undefined}
                    onEdit={isAdmin ? (entry, index) => openModal(day, entry, index) : undefined}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {(isAdmin || isEmployee) && (
          <AddEntryModal
            isOpen={isModalOpen}
            onClose={closeModal}
            onSave={saveEntry}
            selectedDate={selectedDate}
            entryToEdit={entryToEdit}
            editIndex={editIndex}
            employees={employees}
            currentUser={user}
            canManageHolidays={isAdmin}
            canManageAlerts={isAdmin}
            holidays={
              selectedDate ? (holidaysByDate[format(selectedDate, "yyyy-MM-dd")] || []) : []
            }
            onHolidayChanged={fetchMonthData}
            alerts={
              selectedDate ? (alertsByDate[format(selectedDate, "yyyy-MM-dd")] || []) : []
            }
            onCreateAlert={(payload) => api.post("/alerts", payload)}
            onUpdateAlert={(id, payload) => api.put(`/alerts/${id}`, payload)}
            onDeleteAlert={(id) => api.delete(`/alerts/${id}`)}
            onAlertChanged={fetchMonthData}
            plannedLeaves={
              selectedDate
                ? ((entriesByDate[format(selectedDate, "yyyy-MM-dd")] || []).filter(
                    (e) => e.status === "planned_forced_leave"
                  ))
                : []
            }
            onPlChanged={fetchMonthData}
            plannedOnly={isEmployee && !isAdmin}
          />
        )}

        {isAdmin && (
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
        )}
      </div>
    </>
  );
}