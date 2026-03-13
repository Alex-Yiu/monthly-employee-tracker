import React from "react";
import Modal from "react-modal";
import { format } from "date-fns";
import api from "../api/axios";

const STATUS_LABELS = {
  on_duty: "On duty",
  cto: "CTO",
  on_leave: "On leave",
  auto_offset: "Auto-offset",
  on_leave_not_filed: "Leave (not filed)",
  auto_offset_not_filed: "Auto-offset (not filed)",
};

const STATUS_COLORS = {
  on_duty: "#7F4F24",
  cto: "#016630",
  on_leave: "#E64444",
  auto_offset: "#4196E4",
  on_leave_not_filed: "#FBBE80",
  auto_offset_not_filed: "#B4A7D6",
};

export default function ViewEntryModal({
  isOpen,
  onClose,
  entry,
  selectedDate,
}) {
  const safeIsOpen = Boolean(isOpen && entry);

  const titleDate = selectedDate ? format(selectedDate, "MMM d, yyyy") : "";
  const statusLabel = entry ? STATUS_LABELS[entry.status] || entry.status || "—" : "—";
  const statusColor = entry
    ? STATUS_COLORS[entry.status] || entry.color || "#6B7280"
    : "#6B7280";

  const isLeaveStatus =
    entry?.status === "on_leave" || entry?.status === "on_leave_not_filed";

  const leaveTypeDisplay =
    entry?.leave_type === "Others"
      ? entry?.leave_type_other || "Others"
      : entry?.leave_type || "—";

  const hasAttachment = !!entry?.attachment_path;

  const handleDownload = async () => {
    if (!entry?.id || !entry?.attachment_path) return;

    try {
      const res = await api.get(`/calendar-entries/${entry.id}/download`, {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", entry.original_file_name || "attachment");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download failed:", err);
      alert("Failed to download attachment.");
    }
  };

  return (
    <Modal
      isOpen={safeIsOpen}
      onRequestClose={onClose}
      shouldCloseOnOverlayClick
      shouldCloseOnEsc
      closeTimeoutMS={150}
      className="fixed inset-0 z-50 flex items-center justify-center outline-none p-6 sm:p-8 md:p-10"
      overlayClassName="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-gray-200 max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="px-8 pt-8 pb-5 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">
            View • {titleDate}
          </h2>
          <p className="text-sm text-gray-500 mt-1">Employee entry details</p>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto px-8 py-8">
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date
                </label>
                <div className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900">
                  {entry?.date ? format(new Date(entry.date), "MMM d, yyyy") : "—"}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Employee
                </label>
                <div className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900">
                  {entry?.name || "—"}
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Status
                </label>
                <div className="flex">
                  <span
                    className="inline-flex items-center px-5 py-2 rounded-full text-sm font-semibold text-white"
                    style={{ backgroundColor: statusColor }}
                  >
                    {statusLabel}
                  </span>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Remarks
                </label>
                <div className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900 min-h-14">
                  {entry?.remarks?.trim() ? entry.remarks : "No remarks"}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Leave Type
                </label>
                <div className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900">
                  {isLeaveStatus ? leaveTypeDisplay : "Not applicable"}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Attachment
                </label>
                <div className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-gray-900 break-all">
                  {hasAttachment
                    ? entry?.original_file_name || "Attachment available"
                    : "No attachment"}
                </div>
              </div>

              {hasAttachment && (
                <div className="md:col-span-2">
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center justify-center px-5 py-3 rounded-xl font-semibold text-white bg-[#F28920] hover:bg-[#E07A1A] transition"
                  >
                    Download attachment
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="px-8 py-6 border-t border-gray-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-8 py-3 text-gray-700 font-medium rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}