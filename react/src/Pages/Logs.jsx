// src/Pages/Logs.jsx
import React, { useState, useEffect } from "react";
import Navbar from "../Components/Navbar";
import { IconPencil, IconChevronUp, IconChevronDown } from "@tabler/icons-react";

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    const savedLogs = JSON.parse(localStorage.getItem("activityLogs") || "[]");
    const sortedLogs = savedLogs.sort((a, b) => b.id - a.id);
    setLogs(sortedLogs);
  }, []);

  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === "activityLogs") {
        const savedLogs = JSON.parse(e.newValue || "[]");
        const sortedLogs = savedLogs.sort((a, b) => b.id - a.id);
        setLogs(sortedLogs);
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Helper to render action with colored status badges
  const renderAction = (text) => {
    // Example pattern: "Change Alexander's Status from **On leave** to **Compensatory time off**"
    return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        const content = part.slice(2, -2).trim();

        // You can extend these conditions with more status types
        let badgeStyle = "bg-gray-100 text-gray-700";
        if (content.toLowerCase().includes("leave")) {
          badgeStyle = "bg-rose-100 text-rose-700 border border-rose-200";
        } else if (
          content.toLowerCase().includes("compensatory") ||
          content.toLowerCase().includes("comp time")
        ) {
          badgeStyle = "bg-emerald-100 text-emerald-700 border border-emerald-200";
        }


        return (
          <span
            key={i}
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium ${badgeStyle}`}
          >
            {content}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-gray-50/70 pt-20 md:pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200/80 overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/40">
              <h1 className="text-lg md:text-xl font-semibold text-gray-900">
                Activity Log
              </h1>

              <button
                onClick={() => setExpanded(!expanded)}
                className="p-1.5 rounded-lg hover:bg-gray-200/70 transition-colors"
                title={expanded ? "Collapse" : "Expand all"}
              >
                {expanded ? (
                  <IconChevronUp size={18} stroke={2.5} />
                ) : (
                  <IconChevronDown size={18} stroke={2.5} />
                )}
              </button>
            </div>

            {/* Content */}
            {expanded && (
              <div className="divide-y divide-gray-100">
                {logs.length > 0 ? (
                  logs.map((log) => (
                    <div
                      key={log.id}
                      className="px-5 py-3.5 flex items-start gap-3.5 hover:bg-gray-50/60 transition-colors"
                    >
                      <div className="mt-0.5">
                        <IconPencil
                          size={17}
                          stroke={2}
                          className="text-gray-400"
                        />
                      </div>

                      <div className="flex-1 min-w-0 text-sm text-gray-700 leading-relaxed">
                        <span className="font-medium text-gray-900">
                          {log.actor}
                        </span>{" "}
                        {renderAction(log.action)}
                      </div>

                      <div className="text-xs text-gray-500 whitespace-nowrap pt-0.5">
                        {log.timestamp}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-16 text-center text-gray-500 text-sm">
                    No activity logged yet.
                  </div>
                )}
              </div>
            )}

            {!expanded && (
              <div className="py-10 text-center text-gray-500 text-sm bg-gray-50/30">
                Log is collapsed • {logs.length} entries
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}