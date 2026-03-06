// src/Components/TableCard.jsx
import React, { useMemo, useRef, useState, useEffect } from "react";
import {
  IconDotsVertical,
  IconFilesOff,
  IconDeviceLaptop,
  IconChevronDown,
  IconChevronUp,
  IconSortAscendingLetters,
  IconSortDescendingLetters,
  IconSortAscending,
  IconSortDescending,
  IconCheck,
} from "@tabler/icons-react";
import { format } from "date-fns";

function TableCard({
  title,
  icon: Icon = IconFilesOff,
  data = [],
  selectedDate,
}) {
  let iconBg = "bg-gray-100";
  let iconColor = "text-gray-700";

  if (title.includes("On leave (Not filed)")) {
    iconBg = "bg-[#FBBE80]";
    iconColor = "text-white";
  } else if (title.includes("Auto-offset (Not filed)")) {
    iconBg = "bg-[#B4A7D6]";
    iconColor = "text-white";
  } else if (title === "Planned forced leaves") {
    iconBg = "bg-[#FEE2E2]";
    iconColor = "text-[#B91C1C]";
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

  const isLeaveCard = title === "On leave" || title.includes("On leave (Not filed)");
  const isCtoCard = title === "CTO";
  const hasAccordion = isLeaveCard || isCtoCard;

  const [expandedId, setExpandedId] = useState(null);

  const DEFAULT_VISIBLE_ROWS = 5;
  const [showAllRows, setShowAllRows] = useState(false);

  const SORTS = {
    TOTAL_DESC: "TOTAL_DESC",
    TOTAL_ASC: "TOTAL_ASC",
    NAME_ASC: "NAME_ASC",
    NAME_DESC: "NAME_DESC",
  };
  const [sortMode, setSortMode] = useState(SORTS.TOTAL_DESC);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onDown = (e) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const getNameParts = (name = "") => {
    const parts = name.split(", ");
    const lastName = parts[0] || "";
    const rest = parts.slice(1).join(", ") || "";
    return { lastName, rest };
  };

  const normalize = (s = "") => s.toString().trim().toLowerCase();

  const getFullNameForSort = (row) => {
    const { lastName, rest } = getNameParts(row?.name || "");
    return `${normalize(lastName)}|${normalize(rest)}`;
  };

  const sortedData = useMemo(() => {
    const list = [...data];

    const byTotalAsc = (a, b) => (a.total || 0) - (b.total || 0);
    const byTotalDesc = (a, b) => (b.total || 0) - (a.total || 0);
    const byNameAsc = (a, b) => getFullNameForSort(a).localeCompare(getFullNameForSort(b));
    const byNameDesc = (a, b) => getFullNameForSort(b).localeCompare(getFullNameForSort(a));

    const withTie = (primaryFn) => (a, b) => {
      const r = primaryFn(a, b);
      if (r !== 0) return r;
      return byNameAsc(a, b);
    };

    if (sortMode === SORTS.TOTAL_ASC) return list.sort(withTie(byTotalAsc));
    if (sortMode === SORTS.NAME_ASC) return list.sort(withTie(byNameAsc));
    if (sortMode === SORTS.NAME_DESC) return list.sort(withTie(byNameDesc));
    return list.sort(withTie(byTotalDesc));
  }, [data, sortMode]);

  const visibleData = useMemo(() => {
    if (showAllRows) return sortedData;
    return sortedData.slice(0, DEFAULT_VISIBLE_ROWS);
  }, [sortedData, showAllRows]);

  const canToggleRows = sortedData.length > DEFAULT_VISIBLE_ROWS;

  useEffect(() => {
    if (showAllRows) return;
    const visibleIds = new Set(
      sortedData
        .slice(0, DEFAULT_VISIBLE_ROWS)
        .map((row, index) => row.employee_id || row.id || row.name || index)
    );
    if (expandedId != null && !visibleIds.has(expandedId)) {
      setExpandedId(null);
    }
  }, [showAllRows, sortedData, expandedId]);

  const renderLeaveType = (leaveType, leaveOther) => {
    if (!leaveType) return null;
    if (leaveType === "Others") return (leaveOther || "").trim() || "Others";
    return leaveType;
  };

  const getLatestLeaveLabel = (row) => {
    const latest = row?.latest;
    return renderLeaveType(latest?.leave_type, latest?.leave_type_other);
  };

  const getCtoEntryType = (e) => {
    const t = (e?.type || e?.status || "").toString().trim().toLowerCase();
    if (t === "auto_offset" || t === "auto-offset") return "auto_offset";
    if (t === "cto") return "cto";
    return t || "cto";
  };

  const formatCtoEntryLabel = (e) => {
    const t = getCtoEntryType(e);
    return t === "auto_offset" ? "Auto-Offset" : "CTO";
  };

  const getLatestCtoHasAutoOffset = (row) => {
    const latest = row?.latest;
    const t = getCtoEntryType(latest);
    return t === "auto_offset";
  };

  const renderLeaveHistory = (row) => {
    const entries = row.entries || [];
    if (entries.length === 0) {
      return <div className="px-4 sm:px-6 py-4 text-sm text-gray-500">No leave history found.</div>;
    }

    return (
      <div className="px-4 sm:px-6 pb-5">
        <div className="mt-3 rounded-xl border border-gray-200 overflow-hidden bg-white shadow-sm">
          <div className="bg-gray-50 px-4 py-2.5 text-[11px] sm:text-xs font-semibold text-gray-600 uppercase tracking-wide">
            Leave History
          </div>

          <div className="divide-y divide-gray-200">
            {entries.map((e, idx) => {
              const dateText = e.date ? format(new Date(e.date), "MMM d, yyyy") : "—";
              const leaveText = renderLeaveType(e.leave_type, e.leave_type_other) || "—";

              return (
                <div key={idx} className="px-4 py-3.5 bg-white">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900">{leaveText}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{dateText}</p>

                      {e.remarks ? (
                        <p className="text-sm text-gray-700 mt-2 wrap-break-word">
                          <span className="font-medium">Remarks:</span> {e.remarks}
                        </p>
                      ) : null}
                    </div>

                    {e.has_attachment ? (
                      <span className="shrink-0 text-[11px] px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                        Attachment
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderCtoHistory = (row) => {
    const entries = row.entries || [];
    if (entries.length === 0) {
      return <div className="px-4 sm:px-6 py-4 text-sm text-gray-500">No CTO history found.</div>;
    }

    return (
      <div className="px-4 sm:px-6 pb-5">
        <div className="mt-3 rounded-xl border border-gray-200 overflow-hidden bg-white shadow-sm">
          <div className="bg-gray-50 px-4 py-2.5 text-[11px] sm:text-xs font-semibold text-gray-600 uppercase tracking-wide">
            CTO History
          </div>

          <div className="divide-y divide-gray-200">
            {entries.map((e, idx) => {
              const dateText = e.date ? format(new Date(e.date), "MMM d, yyyy") : "—";
              const type = getCtoEntryType(e);
              const label = formatCtoEntryLabel(e);

              return (
                <div key={idx} className="px-4 py-3.5 bg-white">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-gray-900">{label}</p>
                        {type === "auto_offset" ? (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                            Auto-Offset
                          </span>
                        ) : null}
                      </div>

                      <p className="text-xs text-gray-500 mt-0.5">{dateText}</p>

                      {e.remarks ? (
                        <p className="text-sm text-gray-700 mt-2 wrap-break-word">
                          <span className="font-medium">Remarks:</span> {e.remarks}
                        </p>
                      ) : null}
                    </div>

                    {e.has_attachment ? (
                      <span className="shrink-0 text-[11px] px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                        Attachment
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const SortItem = ({ active, icon, label, onClick }) => (
    <button
      type="button"
      onClick={onClick}
      className={`
        w-full flex items-center justify-between gap-3 px-3 py-2 text-sm
        hover:bg-gray-50 transition-colors
        ${active ? "text-gray-900 font-medium" : "text-gray-700"}
      `}
    >
      <div className="flex items-center gap-2">
        {icon}
        <span>{label}</span>
      </div>
      {active ? <IconCheck size={16} className="text-[#F28920]" /> : null}
    </button>
  );

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="flex items-center justify-between px-4 sm:px-5 py-4 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-8 h-8 flex items-center justify-center rounded-lg ${iconBg} shrink-0`}>
            {title === "On duty" ? (
              <IconDeviceLaptop size={20} stroke={2} className={iconColor} />
            ) : (
              <Icon size={20} stroke={2} className={iconColor} />
            )}
          </div>
          <h3 className="text-base font-semibold text-gray-900 truncate">{title}</h3>
        </div>

        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="text-gray-400 hover:text-gray-700 transition-colors p-2 rounded-md hover:bg-gray-100"
            aria-label="Table options"
          >
            <IconDotsVertical size={20} stroke={2} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden">
              <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50 border-b border-gray-200">
                Sort
              </div>

              <div className="py-1">
                <SortItem
                  active={sortMode === SORTS.TOTAL_DESC}
                  icon={<IconSortDescending size={18} className="text-gray-500" />}
                  label="Total (High → Low)"
                  onClick={() => {
                    setSortMode(SORTS.TOTAL_DESC);
                    setMenuOpen(false);
                  }}
                />
                <SortItem
                  active={sortMode === SORTS.TOTAL_ASC}
                  icon={<IconSortAscending size={18} className="text-gray-500" />}
                  label="Total (Low → High)"
                  onClick={() => {
                    setSortMode(SORTS.TOTAL_ASC);
                    setMenuOpen(false);
                  }}
                />
                <div className="my-1 border-t border-gray-100" />
                <SortItem
                  active={sortMode === SORTS.NAME_ASC}
                  icon={<IconSortAscendingLetters size={18} className="text-gray-500" />}
                  label="Name (A → Z)"
                  onClick={() => {
                    setSortMode(SORTS.NAME_ASC);
                    setMenuOpen(false);
                  }}
                />
                <SortItem
                  active={sortMode === SORTS.NAME_DESC}
                  icon={<IconSortDescendingLetters size={18} className="text-gray-500" />}
                  label="Name (Z → A)"
                  onClick={() => {
                    setSortMode(SORTS.NAME_DESC);
                    setMenuOpen(false);
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-hidden">
        {sortedData.length > 0 ? (
          <>
            <table className="w-full table-fixed md:table-auto divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 sm:px-6 py-3 text-left text-[11px] sm:text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Employee
                  </th>
                  <th className="hidden md:table-cell px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                    Total
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-gray-200">
                {visibleData.map((row, index) => {
                  let rowBgClass = "";
                  let textClass = "text-gray-900";

                  if (title === "CTO") {
                    if ((row.total || 0) >= 5) {
                      rowBgClass = "bg-red-50/70";
                      textClass = "text-red-700 font-semibold";
                    } else if ((row.total || 0) === 4) {
                      rowBgClass = "bg-amber-50/70";
                      textClass = "text-amber-700 font-semibold";
                    }
                  } else if (isWarningTable) {
                    if ((row.total || 0) >= 5) {
                      rowBgClass = "bg-red-50/60";
                      textClass = "text-red-700";
                    } else if ((row.total || 0) === 4) {
                      rowBgClass = "bg-amber-50/60";
                      textClass = "text-amber-700";
                    }
                  }

                  const { lastName, rest } = getNameParts(row.name);
                  const rowId = row.employee_id || row.id || row.name || index;
                  const isOpen = expandedId === rowId;
                  const rowClickable = hasAccordion;
                  const leaveBadge = isLeaveCard ? getLatestLeaveLabel(row) : null;
                  const showAutoOffsetBadge = isCtoCard ? getLatestCtoHasAutoOffset(row) : false;

                  return (
                    <React.Fragment key={rowId}>
                      <tr
                        className={`hover:bg-gray-50 transition-colors ${rowBgClass} ${
                          rowClickable ? "cursor-pointer" : ""
                        }`}
                        onClick={() => {
                          if (!rowClickable) return;
                          setExpandedId(isOpen ? null : rowId);
                        }}
                        title={rowClickable ? "Click to view history" : undefined}
                      >
                        <td className={`px-0 md:px-6 py-0 md:py-4 text-sm ${textClass}`}>
                          {/* Mobile row */}
                          <div className="md:hidden px-4 py-4">
                            <div className="flex items-start gap-3">
                              {hasAccordion ? (
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  className="mt-0.5 shrink-0 text-gray-400"
                                  aria-hidden="true"
                                >
                                  {isOpen ? (
                                    <IconChevronUp size={18} />
                                  ) : (
                                    <IconChevronDown size={18} />
                                  )}
                                </button>
                              ) : null}

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0 flex-1">
                                    <div className="font-semibold leading-6 wrap-break-word">
                                      {lastName}
                                      {rest ? `, ${rest}` : ""}
                                    </div>

                                    {(leaveBadge || showAutoOffsetBadge) && (
                                      <div className="mt-2 flex flex-wrap gap-2">
                                        {leaveBadge ? (
                                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                                            {leaveBadge}
                                          </span>
                                        ) : null}

                                        {showAutoOffsetBadge ? (
                                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                            Auto-Offset
                                          </span>
                                        ) : null}
                                      </div>
                                    )}
                                  </div>

                                  <span
                                    className={`
                                      shrink-0 inline-flex items-center justify-center
                                      min-w-8 px-2.5 py-1 rounded-full text-xs font-semibold border
                                      ${rowBgClass ? "bg-white/80 border-current/15" : "bg-gray-50 border-gray-200 text-gray-700"}
                                    `}
                                  >
                                    {row.total || 0}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Desktop row */}
                          <div className="hidden md:flex items-center gap-2">
                            {hasAccordion ? (
                              isOpen ? (
                                <IconChevronUp size={18} className="text-gray-400" />
                              ) : (
                                <IconChevronDown size={18} className="text-gray-400" />
                              )
                            ) : null}

                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-semibold truncate">
                                {lastName}
                                {rest ? `, ${rest}` : ""}
                              </span>

                              {leaveBadge ? (
                                <span className="shrink-0 text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                                  {leaveBadge}
                                </span>
                              ) : null}

                              {showAutoOffsetBadge ? (
                                <span className="shrink-0 text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                  Auto-Offset
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </td>

                        <td className={`hidden md:table-cell px-6 py-4 whitespace-nowrap text-sm ${textClass} text-right`}>
                          {row.total || 0}
                        </td>
                      </tr>

                      {hasAccordion && isOpen && (
                        <tr className="bg-white">
                          <td colSpan={2} className="p-0">
                            {isLeaveCard ? renderLeaveHistory(row) : null}
                            {isCtoCard ? renderCtoHistory(row) : null}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>

            {canToggleRows ? (
              <div className="flex justify-center sm:justify-end px-4 sm:px-5 py-3 bg-white border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAllRows((v) => !v)}
                  className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 px-3 py-2 rounded-md transition"
                >
                  {showAllRows ? (
                    <>
                      Show less
                      <IconChevronUp size={18} className="text-gray-500" />
                    </>
                  ) : (
                    <>
                      View all ({sortedData.length})
                      <IconChevronDown size={18} className="text-gray-500" />
                    </>
                  )}
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <div className="py-12 text-center text-gray-500 px-4">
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

export default React.memo(TableCard);