// src/Pages/Dashboard.jsx
import React, { useState, useEffect, useContext, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import Navbar from "../Components/Navbar";
import StatCard from "../Components/StatCard";
import TableCard from "../Components/TableCard";
import api from "../api/axios";
import {
  IconDoorExit,
  IconPerspectiveOff,
  IconUserOff,
  IconUserMinus,
  IconClockExclamation,
  IconDeviceLaptop,
} from "@tabler/icons-react";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// ✅ UX helper: turn selected months into human-readable ranges
function buildMonthRanges(monthNumbers) {
  const sorted = [...monthNumbers].sort((a, b) => a - b);
  if (!sorted.length) return [];

  const ranges = [];
  let start = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    if (cur === prev + 1) {
      prev = cur;
    } else {
      ranges.push([start, prev]);
      start = cur;
      prev = cur;
    }
  }
  ranges.push([start, prev]);

  return ranges;
}

function formatRangesLong(monthNumbers, year) {
  if (!monthNumbers.length) return `${year}`;

  const sorted = [...monthNumbers].sort((a, b) => a - b);

  if (sorted.length === 12) return `January – December ${year}`;

  const ranges = buildMonthRanges(sorted);
  const parts = ranges.map(([s, e]) => {
    if (s === e) return MONTHS[s - 1];
    return `${MONTHS[s - 1]} – ${MONTHS[e - 1]}`;
  });

  return `${parts.join(", ")} ${year}`;
}

function formatRangesShort(monthNumbers) {
  if (!monthNumbers.length) return "Select months";

  const sorted = [...monthNumbers].sort((a, b) => a - b);

  if (sorted.length === 12) return "All months";

  // if strictly consecutive, show "January – March"
  const isConsecutive = sorted.every((m, i) => i === 0 || m === sorted[i - 1] + 1);
  if (isConsecutive && sorted.length > 1) {
    return `${MONTHS[sorted[0] - 1]} – ${MONTHS[sorted[sorted.length - 1] - 1]}`;
  }

  // if not consecutive:
  // - 1 month: "January"
  // - 2 months: "January, March"
  // - 3+ months: "January, March +1"
  if (sorted.length === 1) return MONTHS[sorted[0] - 1];
  if (sorted.length === 2) return `${MONTHS[sorted[0] - 1]}, ${MONTHS[sorted[1] - 1]}`;
  return `${MONTHS[sorted[0] - 1]}, ${MONTHS[sorted[1] - 1]} +${sorted.length - 2}`;
}

export default function Dashboard() {
  const today = new Date();
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  // ✅ multi-month selection (default: current month)
  const [selectedMonths, setSelectedMonths] = useState([today.getMonth() + 1]);

  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);

  const yearRef = useRef(null);
  const monthRef = useRef(null);

  const [stats, setStats] = useState({
    on_leave: 0,
    cto: 0,
    auto_offset: 0,
    on_leave_not_filed: 0,
    auto_offset_not_filed: 0,
    total_entries: 0,
  });

  const [onLeaveNotFiled, setOnLeaveNotFiled] = useState([]);
  const [autoOffsetNotFiled, setAutoOffsetNotFiled] = useState([]);
  const [onLeave, setOnLeave] = useState([]);
  const [autoOffset, setAutoOffset] = useState([]);
  const [cto, setCto] = useState([]);
  const [onDuty, setOnDuty] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { isAuthenticated } = useContext(AuthContext);
  const navigate = useNavigate();

  // Protect page
  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      const clickedOutsideYear =
        yearRef.current && !yearRef.current.contains(event.target);
      const clickedOutsideMonth =
        monthRef.current && !monthRef.current.contains(event.target);

      if (clickedOutsideYear) setShowYearDropdown(false);
      if (clickedOutsideMonth) setShowMonthDropdown(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const years = Array.from({ length: 11 }, (_, i) => 2020 + i);

  const sortedMonths = useMemo(() => {
    return [...selectedMonths].sort((a, b) => a - b);
  }, [selectedMonths]);

  // ✅ Header label: show full readable ranges + year
  const headerLabel = useMemo(() => {
    return formatRangesLong(sortedMonths, selectedYear);
  }, [sortedMonths, selectedYear]);

  // ✅ Button label: compact but readable
  const monthButtonLabel = useMemo(() => {
    return formatRangesShort(sortedMonths);
  }, [sortedMonths]);

  // Fetch ALL dashboard data in ONE call
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);

      // ✅ build months[]=YYYY-MM array for backend
      const monthsParam = sortedMonths.map((m) => {
        return `${selectedYear}-${String(m).padStart(2, "0")}`;
      });

      try {
        const res = await api.get("/dashboard/all", {
          params: { months: monthsParam },
        });

        const data = res.data;

        setStats(data.stats || {});
        setOnLeaveNotFiled(data.on_leave_not_filed || []);
        setAutoOffsetNotFiled(data.auto_offset_not_filed || []);
        setOnLeave(data.on_leave || []);
        setAutoOffset(data.auto_offset || []);
        setCto(data.cto || []);
        setOnDuty(data.on_duty || []);
      } catch (err) {
        console.error("Dashboard fetch error:", err.response?.data || err.message);
        setError("Failed to load dashboard data. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [isAuthenticated, selectedYear, sortedMonths, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-[#F28920] mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-red-600 text-lg font-medium">{error}</p>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main className="bg-white min-h-screen pt-16 md:pt-20">
        <div className="max-w-7xl mx-auto px-6 py-8 space-y-10">
          {/* Top bar with dropdown pickers */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-900">
              Dashboard Overview 
            </h1>

            <div className="flex items-center gap-3">
              {/* Year Dropdown */}
              <div className="relative min-w-27.5" ref={yearRef}>
                <button
                  type="button"
                  onClick={() => {
                    setShowYearDropdown(!showYearDropdown);
                    setShowMonthDropdown(false);
                  }}
                  className={`
                    w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium
                    bg-white border border-gray-300 rounded-md text-gray-800
                    hover:border-[#F28920]/60 hover:shadow-sm
                    focus:outline-none focus:ring-2 focus:ring-[#F28920]/30 focus:border-[#F28920]/50
                    transition-all duration-200
                    ${showYearDropdown ? "border-[#F28920] shadow-md" : ""}
                  `}
                >
                  <span>{selectedYear}</span>
                  <svg
                    className={`w-4 h-4 text-gray-600 transition-transform ${showYearDropdown ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showYearDropdown && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowYearDropdown(false)} />
                    <div className="absolute right-0 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
                      <div className="py-1">
                        {years.map((year) => (
                          <button
                            key={year}
                            type="button"
                            onClick={() => {
                              setSelectedYear(year);
                              setShowYearDropdown(false);
                            }}
                            className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between ${
                              year === selectedYear
                                ? "bg-[#F28920]/10 text-[#F28920] font-medium"
                                : "text-gray-800 hover:bg-gray-50"
                            }`}
                          >
                            {year}
                            {year === selectedYear && <span className="text-[#F28920]">✓</span>}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* ✅ Month Dropdown (multi-select) - improved UI/UX + NO horizontal scrollbar */}
              <div className="relative min-w-40" ref={monthRef}>
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={showMonthDropdown}
                  onClick={() => {
                    setShowMonthDropdown(!showMonthDropdown);
                    setShowYearDropdown(false);
                  }}
                  className={`
                    w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium
                    bg-white border border-gray-300 rounded-md text-gray-800
                    hover:border-[#F28920]/60 hover:shadow-sm
                    focus:outline-none focus:ring-2 focus:ring-[#F28920]/30 focus:border-[#F28920]/50
                    transition-all duration-200
                    ${showMonthDropdown ? "border-[#F28920] shadow-md" : ""}
                  `}
                >
                  <span className="truncate">{monthButtonLabel}</span>
                  <svg
                    className={`w-4 h-4 text-gray-600 transition-transform ${showMonthDropdown ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showMonthDropdown && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowMonthDropdown(false)} />

                    <div
                      className="
                        absolute right-0 mt-2 z-50
                        w-72 sm:w-80
                        bg-white border border-gray-200 rounded-lg shadow-xl
                        ring-1 ring-black/5
                        overflow-hidden
                      "
                    >
                      {/* Quick actions (sticky) */}
                      <div className="sticky top-0 z-10 bg-gray-50/95 backdrop-blur border-b border-gray-200 p-2">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])}
                            className="
                              w-full h-9 px-3
                              inline-flex items-center justify-center
                              text-xs font-semibold
                              rounded-md
                              border border-gray-200
                              bg-white text-gray-700
                              hover:bg-gray-100
                              active:scale-[0.99]
                              transition
                            "
                          >
                            Select all
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedMonths([today.getMonth() + 1])}
                            className="
                              w-full h-9 px-3
                              inline-flex items-center justify-center
                              text-xs font-semibold
                              rounded-md
                              border border-gray-200
                              bg-white text-gray-700
                              hover:bg-gray-100
                              active:scale-[0.99]
                              transition
                            "
                          >
                            Reset
                          </button>
                        </div>

                        <div className="mt-2 px-1 text-[11px] text-gray-500 flex items-center justify-between">
                          <span>Pick one or more months</span>
                          <span className="font-medium text-gray-600">{selectedMonths.length} selected</span>
                        </div>
                      </div>

                      {/* Month list (important: overflow-x-hidden to remove bottom horizontal scrollbar) */}
                      <div
                        className="max-h-72 overflow-y-auto overflow-x-hidden py-1"
                        role="listbox"
                        aria-label="Select months"
                      >
                        {MONTHS.map((month, idx) => {
                          const monthNum = idx + 1;
                          const isSelected = selectedMonths.includes(monthNum);

                          return (
                            <button
                              key={month}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setSelectedMonths((prev) => {
                                  if (prev.includes(monthNum)) {
                                    const next = prev.filter((m) => m !== monthNum);
                                    return next.length ? next : prev; // prevent empty selection
                                  }
                                  return [...prev, monthNum];
                                });
                              }}
                              className={`
                                w-full px-3 py-2 text-sm
                                flex items-center justify-between
                                rounded-md mx-1
                                transition
                                ${isSelected
                                  ? "bg-[#F28920]/10 text-[#F28920] font-semibold"
                                  : "text-gray-800 hover:bg-gray-50"
                                }
                              `}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`
                                    h-4 w-4 rounded border shrink-0
                                    flex items-center justify-center
                                    ${isSelected ? "border-[#F28920] bg-[#F28920]/10" : "border-gray-300 bg-white"}
                                  `}
                                >
                                  {isSelected && <span className="text-xs leading-none">✓</span>}
                                </span>
                                <span className="truncate">{month}</span>
                              </span>

                              {isSelected && <span className="text-[#F28920] shrink-0">✓</span>}
                            </button>
                          );
                        })}
                      </div>

                      {/* Footer */}
                      <div className="border-t border-gray-200 px-3 py-2 text-xs text-gray-600 bg-white">
                        {sortedMonths.length === 12
                          ? "Showing: All months"
                          : `Showing: ${formatRangesLong(sortedMonths, selectedYear).replace(` ${selectedYear}`, "")}`}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              icon={IconDoorExit}
              value={stats.on_leave || "0"}
              label="On leave"
              bgHex="#FEF1F8"
              textHex="#E64444"
            />
            <StatCard
              icon={IconPerspectiveOff}
              value={stats.cto || "0"}
              label="Compensatory time off"
              bgHex="#ECFDF2"
              textHex="#016630"
            />
            <StatCard
              icon={IconUserOff}
              value={stats.auto_offset || "0"}
              label="Auto offset"
              bgHex="#E1F1FF"
              textHex="#4196E4"
            />
          </div>

          {/* Table Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <TableCard title="On leave (Not filed)" icon={IconUserMinus} data={onLeaveNotFiled} />
            <TableCard title="Auto-offset (Not filed)" icon={IconClockExclamation} data={autoOffsetNotFiled} />
            <TableCard title="On leave" icon={IconDoorExit} data={onLeave} />
            <TableCard title="Auto-Offset" icon={IconUserOff} data={autoOffset} />
            <TableCard title="CTO" icon={IconPerspectiveOff} data={cto} />
            <TableCard title="On duty" icon={IconDeviceLaptop} data={onDuty} />
          </div>
        </div>
      </main>
    </>
  );
}