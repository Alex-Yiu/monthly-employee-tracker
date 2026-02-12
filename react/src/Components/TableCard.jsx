// src/Components/TableCard.jsx
import React from "react";
import { IconDotsVertical, IconFilesOff, IconDeviceLaptop } from "@tabler/icons-react";
import { format } from "date-fns";

export default function TableCard({ title, icon: Icon = IconFilesOff, data = [], selectedDate }) {
  // Icon background & tint color logic (solid 100% opacity)
  let iconBg = "bg-gray-100";
  let iconColor = "text-gray-700";
  if (title.includes("On leave (Not filed)")) {
    iconBg = "bg-[#FBBE80]";
    iconColor = "text-white";
  } else if (title.includes("Auto-offset (Not filed)")) {
    iconBg = "bg-[#B4A7D6]";
    iconColor = "text-white";
  } else if (title === "On leave") {
    iconBg = "bg-[#E64444]";
    iconColor = "text-white";
  } else if (title === "Auto-Offset") {
    iconBg = "bg-[#4196E4]";
    iconColor = "text-white";
  } else if (title === "CTO") {
    iconBg = "bg-[#016630]";
    iconColor = "text-white";
  } else if (title === "On duty") {
    iconBg = "bg-[#7F4F24]";
    iconColor = "text-white";
  }

  const isWarningTable =
    title.includes("On leave (Not filed)") ||
    title.includes("Auto-offset (Not filed)");

  // Sort by total descending
  const sortedData = [...data].sort((a, b) => b.total - a.total);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 flex items-center justify-center rounded-lg ${iconBg}`}>
            {title === "On duty" ? (
              <IconDeviceLaptop size={20} stroke={2} className={iconColor} />
            ) : (
              <Icon size={20} stroke={2} className={iconColor} />
            )}
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900">
              {title}
            </h3>
          </div>
        </div>
        <button className="text-gray-400 hover:text-gray-700 transition-colors">
          <IconDotsVertical size={20} stroke={2} />
        </button>
      </div>

      {/* Table or empty state */}
      <div className="overflow-x-auto">
        {sortedData.length > 0 ? (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  EMPLOYEE
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  TOTAL
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedData.map((row, index) => {
                let rowBgClass = "";
                let textClass = "text-gray-900";

                // Highlight only for CTO table - more noticeable but still subtle
                if (title === "CTO") {
                  if (row.total >= 5) {
                    rowBgClass = "bg-red-100/80";       // stronger light red
                    textClass = "text-red-800 font-semibold";
                  } else if (row.total === 4) {
                    rowBgClass = "bg-amber-100/80";     // stronger light amber/yellow warning
                    textClass = "text-amber-800 font-semibold";
                  }
                } else if (isWarningTable) {
                  // Original warning logic for other tables
                  if (row.total >= 5) {
                    rowBgClass = "bg-red-50";
                    textClass = "text-red-700";
                  } else if (row.total === 4) {
                    rowBgClass = "bg-amber-50";
                    textClass = "text-amber-700";
                  }
                }

                const nameParts = row.name.split(", ");
                const lastName = nameParts[0] || "";
                const restOfName = nameParts.slice(1).join(", ") || "";

                return (
                  <tr
                    key={index}
                    className={`hover:bg-gray-50 transition-colors ${rowBgClass}`}
                  >
                    <td className={`px-6 py-4 whitespace-nowrap text-sm ${textClass}`}>
                      <span className="font-semibold">{lastName}</span>
                      {restOfName && <span>, {restOfName}</span>}
                    </td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm ${textClass} text-right`}>
                      {row.total}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="py-12 text-center text-gray-500">
            <p className="text-lg font-medium">No data yet</p>
            <p className="mt-2 text-sm">
              No entries found for this category
              {selectedDate && ` on ${format(selectedDate, "MMMM d, yyyy")}`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}