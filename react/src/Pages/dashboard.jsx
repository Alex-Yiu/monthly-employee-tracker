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
  IconBrowserCheck,
} from "@tabler/icons-react";

import { getDashboardFilter, setDashboardFilter } from "../utils/dashboardFilterStorage";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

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

  const isConsecutive = sorted.every((m, i) => i === 0 || m === sorted[i - 1] + 1);
  if (isConsecutive && sorted.length > 1) {
    return `${MONTHS[sorted[0] - 1]} – ${MONTHS[sorted[sorted.length - 1] - 1]}`;
  }

  if (sorted.length === 1) return MONTHS[sorted[0] - 1];
  if (sorted.length === 2) return `${MONTHS[sorted[0] - 1]}, ${MONTHS[sorted[1] - 1]}`;
  return `${MONTHS[sorted[0] - 1]}, ${MONTHS[sorted[1] - 1]} +${sorted.length - 2}`;
}

export default function Dashboard() {
  const today = new Date();

  const stored = getDashboardFilter();
  const initialYear =
    stored?.year && Number.isInteger(stored.year) ? stored.year : today.getFullYear();

  const initialMonths =
    Array.isArray(stored?.months) && stored.months.length
      ? stored.months.filter((m) => Number.isInteger(m) && m >= 1 && m <= 12)
      : [today.getMonth() + 1];

  const [selectedYear, setSelectedYear] = useState(initialYear);
  const [selectedMonths, setSelectedMonths] = useState(initialMonths);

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
  const [plannedForcedLeaves, setPlannedForcedLeaves] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(null);
  const [balance, setBalance] = useState(null)

  const { isAuthenticated, isAdmin } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { replace: true });
    }
  }, [isAuthenticated, navigate]);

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

  useEffect(() => {
    if (!isAuthenticated) return;
    setDashboardFilter({ year: selectedYear, months: sortedMonths });
  }, [isAuthenticated, selectedYear, sortedMonths]);

  const headerLabel = useMemo(() => {
    return formatRangesLong(sortedMonths, selectedYear);
  }, [sortedMonths, selectedYear]);

  const monthButtonLabel = useMemo(() => {
    return formatRangesShort(sortedMonths);
  }, [sortedMonths]);

  const applyDashboardData = (data) => {
    setStats(data.stats || {});
    setOnLeaveNotFiled(data.on_leave_not_filed || []);
    setAutoOffsetNotFiled(data.auto_offset_not_filed || []);
    setOnLeave(data.on_leave || []);
    setAutoOffset(data.auto_offset || []);
    setCto(data.cto || []);
    setOnDuty(data.on_duty || []);
    setPlannedForcedLeaves(data.planned_forced_leaves || []);
    setBalance(data.UserBalance);
  };

  const handleExport = async (type) => {
    try {
      setExporting(type);

      const monthsParam = sortedMonths.map((m) => {
        return `${selectedYear}-${String(m).padStart(2, "0")}`;
      });

      const endpoint =
        type === "excel"
          ? "/dashboard/export/excel"
          : "/dashboard/export/csv";

      const response = await api.get(endpoint, {
        params: { months: monthsParam },
        responseType: "blob",
      });

      const contentDisposition = response.headers["content-disposition"];
      let filename = `employee-monthly-report.${type === "excel" ? "xlsx" : "csv"}`;

      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match?.[1]) {
          filename = match[1];
        }
      }

      const blob = new Blob([response.data], {
        type:
          type === "excel"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "text/csv;charset=utf-8;",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed:", err.response?.data || err.message);
      alert("Failed to export report. Please try again.");
    } finally {
      setExporting(null);
    }
  };

  useEffect(() => {

    const controller = new AbortController();

    const fetchDashboardData = async () => {
      setError(null);

      const monthsParam = sortedMonths.map((m) => {
        return `${selectedYear}-${String(m).padStart(2, "0")}`;
      });

      const cacheKey = `dashboard_cache:${selectedYear}:${monthsParam.join(",")}`;

      const cachedRaw = sessionStorage.getItem(cacheKey);
      if (cachedRaw) {
        try {
          const cached = JSON.parse(cachedRaw);
          applyDashboardData(cached);
          setLoading(false);
        } catch {
          // ignore broken cache
        }
      } else {
        setLoading(true);
      }

      try {
        const dashboardRes = await api.get("/dashboard/all", {
          params: { months: monthsParam },
          signal: controller.signal,
        });

        const data = dashboardRes.data || {};

        console.log(data.UserBalance);




        sessionStorage.setItem(cacheKey, JSON.stringify(data));
        applyDashboardData(data);
      } catch (err) {
    if (!isAuthenticated) console.log(true)


        if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") return;

        console.error("Dashboard fetch error:", err.response?.data || err.message);
        setError("Failed to load dashboard data. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();

    return () => controller.abort();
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
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-gray-900">
                Dashboard Overview
              </h1>
              {/* <p className="text-sm text-gray-500">{headerLabel}</p> */}
            </div>

            <div className="flex items-center gap-3">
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
                          <span>Pick one or more    </span>
                          <span className="font-medium text-gray-600">{selectedMonths.length} selected</span>
                        </div>
                      </div>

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
                                    return next.length ? next : prev;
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

                      <div className="border-t border-gray-200 px-3 py-3 bg-white space-y-3">
                        <div className="text-xs text-gray-600">
                          {sortedMonths.length === 12
                            ? "Showing: All months"
                            : `Showing: ${formatRangesLong(sortedMonths, selectedYear).replace(` ${selectedYear}`, "")}`}
                        </div>

                        {isAdmin && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleExport("csv")}
                              disabled={exporting !== null}
                              className="
                                w-full h-9 px-3
                                inline-flex items-center justify-center
                                text-xs font-semibold
                                rounded-md
                                border border-gray-200
                                bg-white text-gray-700
                                hover:bg-gray-100
                                disabled:opacity-50 disabled:cursor-not-allowed
                                transition
                              "
                            >
                              {exporting === "csv" ? "Exporting..." : "Export CSV"}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleExport("excel")}
                              disabled={exporting !== null}
                              className="
                                w-full h-9 px-3
                                inline-flex items-center justify-center
                                text-xs font-semibold
                                rounded-md
                                border border-[#F28920]/30
                                bg-[#F28920]/10 text-[#F28920]
                                hover:bg-[#F28920]/15
                                disabled:opacity-50 disabled:cursor-not-allowed
                                transition
                              "
                            >
                              {exporting === "excel" ? "Exporting..." : "Export Excel"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard icon={IconDoorExit} value={stats.on_leave || "0"} label="On leave" bgHex="#FEF1F8" textHex="#E64444" />
            <StatCard icon={IconPerspectiveOff} value={stats.cto || "0"} label="Compensatory time off" bgHex="#ECFDF2" textHex="#016630" />
            <StatCard icon={IconUserOff} value={stats.auto_offset || "0"} label="Auto offset" bgHex="#E1F1FF" textHex="#4196E4" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <TableCard title="On leave (Not filed)" icon={IconUserMinus} data={onLeaveNotFiled} />
            <TableCard title="Auto-offset (Not filed)" icon={IconClockExclamation} data={autoOffsetNotFiled} />
            <TableCard title="Planned forced leaves" icon={IconBrowserCheck} data={plannedForcedLeaves} />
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
