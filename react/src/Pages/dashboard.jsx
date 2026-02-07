// src/Pages/Dashboard.jsx
import React, { useState, useEffect, useContext } from "react";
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
} from "@tabler/icons-react";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export default function Dashboard() {
  const today = new Date();
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1); // 1-12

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

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  // Protect page – redirect if no user
  useEffect(() => {
    if (!user) {
      console.log("No user found in context → redirect to login");
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  // Generate years (adjust range as needed)
  const years = Array.from({ length: 11 }, (_, i) => 2020 + i);

  // Fetch dashboard data
  useEffect(() => {
    if (!user) return;

    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);

      const monthStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
      console.log("Fetching dashboard for:", monthStr); // debug

      try {
        // All requests use api instance → sends cookies automatically
        const statsRes = await api.get("/dashboard/stats", { params: { month: monthStr } });
        console.log("Stats response:", statsRes.data);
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
      } catch (err) {
        console.error("Dashboard fetch error:", err.response?.data || err.message);
        setError("Failed to load dashboard data. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user, selectedYear, selectedMonth, navigate]);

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
        <div className="max-w-7xl mx-auto px-6 py-6 space-y-8">
          {/* Top bar with monthly picker */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-900">
              Dashboard Overview - {MONTHS[selectedMonth - 1]} {selectedYear}
            </h1>

            <div className="flex items-center gap-4">
              {/* Year selector */}
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="
                  px-4 py-2 border border-gray-300 rounded-md text-sm font-medium
                  focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920]
                  bg-white shadow-sm
                "
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              {/* Month selector */}
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="
                  px-4 py-2 border border-gray-300 rounded-md text-sm font-medium
                  focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920]
                  bg-white shadow-sm
                "
              >
                {MONTHS.map((m, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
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
            <TableCard
              title="On leave (Not filed)"
              icon={IconUserMinus}
              data={onLeaveNotFiled}
            />
            <TableCard
              title="Auto-offset (Not filed)"
              icon={IconClockExclamation}
              data={autoOffsetNotFiled}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <TableCard
              title="On leave"
              icon={IconDoorExit}
              data={onLeave}
            />
            <TableCard
              title="Auto-Offset"
              icon={IconUserOff}
              data={autoOffset}
            />
            <TableCard
              title="CTO"
              icon={IconPerspectiveOff}
              data={cto}
            />
          </div>
        </div>
      </main>
    </>
  );
}