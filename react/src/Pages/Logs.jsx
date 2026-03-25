// src/Pages/Logs.jsx
import React, { useEffect, useState, useContext, useMemo } from "react";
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

  const groupedLogs = useMemo(() => {
    const today = [];
    const yesterday = [];
    const older = [];

    logs.forEach((log) => {
      const created = new Date(log.created_at);
      const now = new Date();

      const createdOnly = new Date(created);
      createdOnly.setHours(0, 0, 0, 0);

      const nowOnly = new Date(now);
      nowOnly.setHours(0, 0, 0, 0);

      const diffDays = (nowOnly - createdOnly) / (1000 * 60 * 60 * 24);

      if (diffDays === 0) today.push(log);
      else if (diffDays === 1) yesterday.push(log);
      else older.push(log);
    });

    return { today, yesterday, older };
  }, [logs]);

  const renderAction = (log) => {
    if (log.action !== "update_status") {
      let clean = log.description
        .replace(/\*\*/g, "")
        .replace(/_/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      clean = clean
        .replace(/\s*on\s*\d{4}-\d{2}-\d{2}\s*\d{2}:\d{2}:\d{2}/gi, "")
        .trim();

      return clean;
    }

    let cleanDesc = log.description
      .replace(/\*\*/g, "")
      .replace(/_/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    cleanDesc = cleanDesc
      .replace(/\s*on\s*\d{4}-\d{2}-\d{2}\s*\d{2}:\d{2}:\d{2}/gi, "")
      .trim();

    const employeeMatch = cleanDesc.match(/changed\s+(.+?)\s+(?:status\s+)?from/i);
    const employeeName = employeeMatch ? employeeMatch[1].trim() : "Unknown";
    const statusMatch = cleanDesc.match(/from\s+(.+?)\s+to\s+(.+)/i);
    const fromStatus = statusMatch ? statusMatch[1].trim() : "Unknown";
    const toStatus = statusMatch ? statusMatch[2].trim() : "Unknown";

    return (
      <>
        changed{" "}
        <span className="font-semibold text-gray-900">{employeeName}</span>'s status from{" "}
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-medium bg-red-100 text-red-700 border border-red-200">
          {fromStatus}
        </span>{" "}
        to{" "}
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-medium bg-green-100 text-green-700 border border-green-200">
          {toStatus}
        </span>
      </>
    );
  };

  const { today, yesterday, older } = groupedLogs;

  const formatTimestamp = (value) => {
    return new Date(value).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const SectionHeader = ({ title, count }) => (
    <div className="px-4 sm:px-6 py-3 bg-gray-50 border-y border-gray-100 flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="w-2 h-2 rounded-full bg-[#F28920]" />
        <h3 className="text-xs sm:text-sm font-bold text-gray-800 uppercase tracking-wide">
          {title}
        </h3>
      </div>

      <span className="text-[11px] sm:text-xs font-medium text-gray-600 bg-white px-2.5 sm:px-3 py-1 rounded-full border border-gray-200">
        {count} {count === 1 ? "entry" : "entries"}
      </span>
    </div>
  );

  const LogItem = ({ log }) => (
    <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-gray-100 last:border-b-0 hover:bg-orange-50/40 transition-colors">
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="shrink-0 mt-0.5">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F28920]/10 flex items-center justify-center">
            <IconPencil size={16} className="text-[#F28920]" stroke={2} />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5 sm:gap-4">
            <div className="min-w-0">
              <p className="text-sm sm:text-[15px] text-gray-800 leading-6 wrap-break-word">
                <span className="font-bold text-gray-900">{log.actor}</span>{" "}
                {renderAction(log)}
              </p>
            </div>

            <div className="shrink-0 text-[11px] sm:text-xs text-gray-500 whitespace-nowrap pt-0.5">
              {formatTimestamp(log.created_at)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const EmptyState = () => (
    <div className="px-6 py-14 text-center">
      <div className="mx-auto w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-4">
        <IconPencil size={20} className="text-gray-400" />
      </div>
      <p className="text-sm text-gray-500 italic">No activity logs found.</p>
    </div>
  );

  const Pagination = () => (
    <div className="px-4 sm:px-6 py-4 border-t border-gray-200 bg-gray-50">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <button
          disabled={!pagination.prev_page_url}
          onClick={() => setPage((prev) => prev - 1)}
          className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl transition-colors ${
            !pagination.prev_page_url
              ? "text-gray-400 cursor-not-allowed bg-gray-100"
              : "text-gray-700 bg-white border border-gray-200 hover:bg-orange-50 hover:text-[#F28920]"
          }`}
        >
          <IconChevronLeft size={16} />
          Previous
        </button>

        <span className="text-sm text-gray-600 text-center">
          Page{" "}
          <span className="font-semibold text-gray-900">
            {pagination.current_page || 1}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-gray-900">
            {pagination.last_page || 1}
          </span>
        </span>

        <button
          disabled={!pagination.next_page_url}
          onClick={() => setPage((prev) => prev + 1)}
          className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl transition-colors ${
            !pagination.next_page_url
              ? "text-gray-400 cursor-not-allowed bg-gray-100"
              : "text-gray-700 bg-white border border-gray-200 hover:bg-orange-50 hover:text-[#F28920]"
          }`}
        >
          Next
          <IconChevronRight size={16} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-gray-50/70 pt-20 md:pt-24 px-3 sm:px-4 pb-8 sm:pb-12">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg sm:shadow-xl border border-gray-200/80 overflow-hidden">
            {/* Header */}
            <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-gray-200 flex items-center justify-between bg-linear-to-r from-white to-gray-50/80">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#F28920] shrink-0" />
                <h1 className="text-lg sm:text-xl font-bold text-gray-900 truncate">
                  Activity Logs
                </h1>
              </div>

              <button
                onClick={() => setExpanded(!expanded)}
                className="p-2 rounded-full hover:bg-gray-100 transition-colors shrink-0"
                aria-label={expanded ? "Collapse logs" : "Expand logs"}
              >
                {expanded ? (
                  <IconChevronUp size={20} className="text-gray-600" />
                ) : (
                  <IconChevronDown size={20} className="text-gray-600" />
                )}
              </button>
            </div>

            {expanded && (
              <div>
                {logs.length === 0 ? (
                  <EmptyState />
                ) : (
                  <>
                    <SectionHeader title="Today" count={today.length} />
                    {today.length > 0 ? (
                      today.map((log) => <LogItem key={log.id} log={log} />)
                    ) : (
                      <div className="px-4 sm:px-6 py-5 text-sm text-gray-400 italic border-b border-gray-100">
                        No entries for today.
                      </div>
                    )}

                    <SectionHeader title="Yesterday" count={yesterday.length} />
                    {yesterday.length > 0 ? (
                      yesterday.map((log) => <LogItem key={log.id} log={log} />)
                    ) : (
                      <div className="px-4 sm:px-6 py-5 text-sm text-gray-400 italic border-b border-gray-100">
                        No entries for yesterday.
                      </div>
                    )}

                    <SectionHeader title="Older" count={older.length} />
                    {older.length > 0 ? (
                      older.map((log) => <LogItem key={log.id} log={log} />)
                    ) : (
                      <div className="px-4 sm:px-6 py-5 text-sm text-gray-400 italic">
                        No older entries.
                      </div>
                    )}
                  </>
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
