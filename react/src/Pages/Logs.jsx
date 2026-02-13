// src/Pages/Logs.jsx
import React, { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar";
import {
  IconPencil,
  IconChevronUp,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [expanded, setExpanded] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const { isAdmin } = useContext(AuthContext);
  const navigate = useNavigate();

  // Redirect non-admins
  useEffect(() => {
    if (!isAdmin) {
      navigate("/", { replace: true });
    }
  }, [isAdmin, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchLogs(page);
    }
  }, [page, isAdmin]);

  const fetchLogs = async (pageNumber) => {
    try {
      const res = await api.get(`/activity-logs?page=${pageNumber}`);
      setLogs(res.data.data || []);
      setPagination(res.data || {});
    } catch (err) {
      console.error("Failed to fetch logs:", err);
    }
  };

  // Group logs by date
  const groupedLogs = () => {
    const today = [];
    const yesterday = [];
    const older = [];
    logs.forEach((log) => {
      const created = new Date(log.created_at);
      const now = new Date();
      const diffDays =
        (now.setHours(0, 0, 0, 0) - created.setHours(0, 0, 0, 0)) /
        (1000 * 60 * 60 * 24);
      if (diffDays === 0) today.push(log);
      else if (diffDays === 1) yesterday.push(log);
      else older.push(log);
    });
    return { today, yesterday, older };
  };

  // Clean action text — remove the redundant date part
  const renderAction = (log) => {
    if (log.action !== "update_status") {
      // For non-status changes (e.g. file attached), clean description and remove date if present
      let clean = log.description
        .replace(/\*\*/g, "")
        .replace(/_/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      // Remove common date patterns like "on 2026-02-16 00:00:00"
      clean = clean.replace(/\s*on\s*\d{4}-\d{2}-\d{2}\s*\d{2}:\d{2}:\d{2}/gi, "").trim();

      return clean;
    }

    // For status change: keep the colored from/to
    let cleanDesc = log.description
      .replace(/\*\*/g, "")
      .replace(/_/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    // Remove date part if it exists
    cleanDesc = cleanDesc.replace(/\s*on\s*\d{4}-\d{2}-\d{2}\s*\d{2}:\d{2}:\d{2}/gi, "").trim();

    const employeeMatch = cleanDesc.match(/changed\s+(.+?)\s+(?:status\s+)?from/i);
    const employeeName = employeeMatch ? employeeMatch[1].trim() : "Unknown";
    const statusMatch = cleanDesc.match(/from\s+(.+?)\s+to\s+(.+)/i);
    const fromStatus = statusMatch ? statusMatch[1].trim() : "Unknown";
    const toStatus = statusMatch ? statusMatch[2].trim() : "Unknown";

    return (
      <>
        changed{" "}
        <span className="font-medium text-gray-900">{employeeName}</span>'s status from{" "}
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
          {fromStatus}
        </span>{" "}
        to{" "}
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
          {toStatus}
        </span>
      </>
    );
  };

  const { today, yesterday, older } = groupedLogs();

  const SectionHeader = ({ title, count }) => (
    <div className="px-6 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-2.5 h-2.5 rounded-full bg-[#F28920]" />
        <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">{title}</h3>
      </div>
      <span className="text-xs font-medium text-gray-600 bg-white px-3 py-1 rounded-full shadow-sm border border-gray-200">
        {count} entries
      </span>
    </div>
  );

  const LogItem = ({ log }) => (
    <div className="px-6 py-4 flex items-start justify-between gap-6 hover:bg-orange-50/40 transition-colors duration-150 border-b border-gray-100 last:border-b-0">
      <div className="flex items-start gap-4 flex-1 min-w-0">
        <div className="shrink-0 mt-1">
          <div className="w-9 h-9 rounded-full bg-[#F28920]/10 flex items-center justify-center">
            <IconPencil size={18} className="text-[#F28920]" stroke={2} />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-semibold text-gray-900">{log.actor}</span>
            <span className="text-gray-700 text-sm">{renderAction(log)}</span>
          </div>
        </div>
      </div>
      {/* Timestamp on the right - this is kept */}
      <div className="shrink-0 text-xs text-gray-500 whitespace-nowrap">
        {new Date(log.created_at).toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        })}
      </div>
    </div>
  );

  const Pagination = () => (
    <div className="px-6 py-4 flex items-center justify-between border-t border-gray-200 bg-gray-50">
      <button
        disabled={!pagination.prev_page_url}
        onClick={() => setPage(page - 1)}
        className={`
          flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-lg
          ${!pagination.prev_page_url
            ? "text-gray-400 cursor-not-allowed bg-gray-100"
            : "text-gray-700 hover:bg-orange-50 hover:text-[#F28920] transition-colors"}
        `}
      >
        <IconChevronLeft size={16} />
        Previous
      </button>
      <span className="text-sm text-gray-600">
        Page <span className="font-semibold text-gray-900">{pagination.current_page}</span> of{" "}
        {pagination.last_page}
      </span>
      <button
        disabled={!pagination.next_page_url}
        onClick={() => setPage(page + 1)}
        className={`
          flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-lg
          ${!pagination.next_page_url
            ? "text-gray-400 cursor-not-allowed bg-gray-100"
            : "text-gray-700 hover:bg-orange-50 hover:text-[#F28920] transition-colors"}
        `}
      >
        Next
        <IconChevronRight size={16} />
      </button>
    </div>
  );

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50/70 pt-24 px-4 pb-12">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200/80 overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5 border-b border-gray-200 flex items-center justify-between bg-linear-to-r from-white to-gray-50/80">
              <h1 className="text-xl font-bold text-gray-900 flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-[#F28920]" />
                Activity Logs
              </h1>
              <button
                onClick={() => setExpanded(!expanded)}
                className="p-2 rounded-full hover:bg-gray-100 transition-colors"
              >
                {expanded ? (
                  <IconChevronUp size={20} className="text-gray-600" />
                ) : (
                  <IconChevronDown size={20} className="text-gray-600" />
                )}
              </button>
            </div>

            {expanded && (
              <div className="divide-y divide-gray-100">
                <SectionHeader title="TODAY" count={today.length} />
                {today.map((log) => (
                  <LogItem key={log.id} log={log} />
                ))}

                <SectionHeader title="YESTERDAY" count={yesterday.length} />
                {yesterday.map((log) => (
                  <LogItem key={log.id} log={log} />
                ))}

                <SectionHeader title="OLDER" count={older.length} />
                {older.map((log) => (
                  <LogItem key={log.id} log={log} />
                ))}

                {logs.length === 0 && (
                  <div className="px-6 py-12 text-center text-gray-500 italic">
                    No activity logs found.
                  </div>
                )}
              </div>
            )}

            <Pagination />
          </div>
        </div>
      </div>
    </>
  );
}