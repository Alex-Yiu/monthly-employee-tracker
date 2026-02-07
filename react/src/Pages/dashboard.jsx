// src/Pages/Dashboard.jsx
import React, { useState, useEffect, useContext, useRef } from "react";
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
  "July", "August", "September", "October", "November", "December"
];

export default function Dashboard() {
  const today = new Date();
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1); // 1-12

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

  const { user, isAuthenticated } = useContext(AuthContext);
  const navigate = useNavigate();

  // Protect page
  useEffect(() => {
    if (!isAuthenticated) {
      console.log("No user found → redirect to login");
      navigate("/login", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        yearRef.current && !yearRef.current.contains(event.target) &&
        monthRef.current && !monthRef.current.contains(event.target)
      ) {
        setShowYearDropdown(false);
        setShowMonthDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Years range - feel free to adjust
  const years = Array.from({ length: 11 }, (_, i) => 2020 + i);

  // Fetch data when year or month changes
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);
      const monthStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
      console.log("Fetching dashboard for:", monthStr);

      try {
        const statsRes = await api.get("/dashboard/stats", { params: { month: monthStr } });
        setStats(statsRes.data || {});

        const onLeaveNotFiledRes = await api.get("/dashboard/on-leave-not-filed", { params: { month: monthStr } });
        setOnLeaveNotFiled(onLeaveNotFiledRes.data || []);

        const autoOffsetNotFiledRes = await api.get("/dashboard/auto-offset-not-filed", { params: { month: monthStr } });
        setAutoOffsetNotFiled(autoOffsetNotFiledRes.data || []);

        const onLeaveRes = await api.get("/dashboard/on-leave", { params: { month: monthStr } });
        setOnLeave(onLeaveRes.data || []);

        const autoOffsetRes = await api.get("/dashboard/auto-offset", { params: { month: monthStr } });
        setAutoOffset(autoOffsetRes.data || []);

        const ctoRes = await api.get("/dashboard/cto", { params: { month: monthStr } });
        setCto(ctoRes.data || []);

        const onDutyRes = await api.get("/dashboard/on-duty", { params: { month: monthStr } });
        setOnDuty(onDutyRes.data || []);
      } catch (err) {
        console.error("Dashboard fetch error:", err.response?.data || err.message);
        setError("Failed to load dashboard data. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [isAuthenticated, selectedYear, selectedMonth, navigate]);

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
              Dashboard Overview - {MONTHS[selectedMonth - 1]} {selectedYear}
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

              {/* Month Dropdown */}
              <div className="relative min-w-40" ref={monthRef}>
                <button
                  type="button"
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
                  <span>{MONTHS[selectedMonth - 1]}</span>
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
                    <div className="absolute right-0 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg z-50 max-h-64 overflow-y-auto">
                      <div className="py-1">
                        {MONTHS.map((month, idx) => {
                          const isSelected = idx + 1 === selectedMonth;
                          return (
                            <button
                              key={month}
                              type="button"
                              onClick={() => {
                                setSelectedMonth(idx + 1);
                                setShowMonthDropdown(false);
                              }}
                              className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between ${
                                isSelected
                                  ? "bg-[#F28920]/10 text-[#F28920] font-medium"
                                  : "text-gray-800 hover:bg-gray-50"
                              }`}
                            >
                              {month}
                              {isSelected && <span className="text-[#F28920]">✓</span>}
                            </button>
                          );
                        })}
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