import React, { useState, useEffect, useRef } from "react";
import Modal from "react-modal";
import { format } from "date-fns";
import { IconEdit, IconSearch } from "@tabler/icons-react";
import api from "../api/axios";

Modal.setAppElement("#root");

const STATUS_OPTIONS = [
  { label: "On duty", color: "#7F4F24" },
  { label: "Compensatory time off (CTO)", color: "#016630" },
  { label: "On leave", color: "#E64444" },
  { label: "Auto-Offset", color: "#4196E4" },
  { label: "On leave (not filed)", color: "#FBBE80" },
  { label: "Auto-offset (not filed)", color: "#B4A7D6" },
];

// ✅ Leave types (RA removed)
const LEAVE_TYPES = [
  "Vacation Leave",
  "Mandatory/Forced Leave",
  "Sick Leave",
  "Wellness Leave",
  "Maternity Leave",
  "Paternity Leave",
  "Special Privilege Leave",
  "Solo Parent Leave",
  "Study Leave",
  "10-Day VAWC Leave",
  "Rehabilitation Privilege",
  "Special Leave Benefits for Women",
  "Special Emergency (Calamity) Leave",
  "Adoption Leave",
  "Others",
];

// ✅ letters-only (allows spaces, hyphen, apostrophe)
const isLettersOnly = (value) => /^[a-zA-Z\s\-']*$/.test(value);

export default function AddEntryModal({
  isOpen,
  onClose,
  onSave,
  selectedDate,
  entryToEdit = null,
  editIndex = null,
  employees = [],
}) {
  const defaultColor = STATUS_OPTIONS[0].color;

  const [entries, setEntries] = useState(() => {
    if (entryToEdit) {
      return [
        {
          id: entryToEdit.id || crypto.randomUUID(),
          employee_id: entryToEdit.employee_id || "",
          name: entryToEdit.name || "",
          remarks: entryToEdit.remarks || "",
          color: entryToEdit.color || defaultColor,

          // ✅ new leave fields (safe defaults)
          leave_type: entryToEdit.leave_type || "",
          leave_type_other: entryToEdit.leave_type_other || "",

          attachment: null,
          attachment_path: entryToEdit.attachment_path || null,
          attachment_name:
            entryToEdit.original_file_name ||
            (entryToEdit.attachment_path
              ? entryToEdit.attachment_path.split("/").pop()
              : null),
          clear_attachment: false,
        },
      ];
    }

    return [
      {
        id: crypto.randomUUID(),
        employee_id: "",
        name: "",
        remarks: "",
        color: defaultColor,

        // ✅ new leave fields
        leave_type: "",
        leave_type_other: "",

        attachment: null,
        attachment_path: null,
        attachment_name: null,
        clear_attachment: false,
      },
    ];
  });

  const [errors, setErrors] = useState([]);
  const [isEditMode, setIsEditMode] = useState(!entryToEdit);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const fileInputRefs = useRef([]);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (entryToEdit) {
      setEntries([
        {
          id: entryToEdit.id || crypto.randomUUID(),
          employee_id: entryToEdit.employee_id || "",
          name: entryToEdit.name || "",
          remarks: entryToEdit.remarks || "",
          color: entryToEdit.color || defaultColor,

          // ✅ keep leave values when editing/viewing existing entry
          leave_type: entryToEdit.leave_type || "",
          leave_type_other: entryToEdit.leave_type_other || "",

          attachment: null,
          attachment_path: entryToEdit.attachment_path || null,
          attachment_name:
            entryToEdit.original_file_name ||
            (entryToEdit.attachment_path
              ? entryToEdit.attachment_path.split("/").pop()
              : null),
          clear_attachment: false,
        },
      ]);
      setErrors([]);
      setIsEditMode(false);
    } else {
      setEntries([
        {
          id: crypto.randomUUID(),
          employee_id: "",
          name: "",
          remarks: "",
          color: defaultColor,

          // ✅ reset leave values
          leave_type: "",
          leave_type_other: "",

          attachment: null,
          attachment_path: null,
          attachment_name: null,
          clear_attachment: false,
        },
      ]);
      setErrors([]);
      setIsEditMode(true);
    }
  }, [entryToEdit, isOpen, defaultColor]);

  const handleEmployeeChange = (index, selectedId) => {
    if (!isEditMode) return;
    const selectedName = employees.find((emp) => emp.id == selectedId)?.name || "";
    const newEntries = [...entries];
    newEntries[index].employee_id = selectedId;
    newEntries[index].name = selectedName;
    setEntries(newEntries);

    const newErrors = [...errors];
    if (newErrors[index]?.name && selectedId) {
      newErrors[index].name = "";
      setErrors(newErrors);
    }
    setSearchTerm("");
  };

  const handleRemarksChange = (index, value) => {
    if (!isEditMode) return;
    const newEntries = [...entries];
    newEntries[index].remarks = value;
    setEntries(newEntries);
  };

  const handleFileChange = (index, e) => {
    if (!isEditMode) return;
    const file = e.target.files[0];
    if (file) {
      const newEntries = [...entries];
      newEntries[index].attachment = file;
      newEntries[index].attachment_name = file.name;
      newEntries[index].attachment_path = null;
      newEntries[index].clear_attachment = false;
      setEntries(newEntries);
    }
  };

  const handleRemoveFile = (index) => {
    if (!isEditMode) return;
    setConfirmAction({ type: "attachment", index });
    setConfirmOpen(true);
  };

  const confirmRemoveFile = () => {
    if (confirmAction?.type === "attachment") {
      const newEntries = [...entries];
      newEntries[confirmAction.index].attachment = null;
      newEntries[confirmAction.index].attachment_name = null;
      newEntries[confirmAction.index].attachment_path = null;
      newEntries[confirmAction.index].clear_attachment = true;
      setEntries(newEntries);
    }
    setConfirmOpen(false);
    setConfirmAction(null);
  };

  const handleDownloadFile = async (index) => {
    const entry = entries[index];
    if (entry.attachment_path) {
      try {
        const res = await api.get(`/calendar-entries/${entry.id}/download`, {
          responseType: "blob",
        });
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute(
          "download",
          entry.original_file_name || entry.attachment_name || "attachment"
        );
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      } catch (err) {
        console.error("Download failed:", err);
        alert("Failed to download attachment.");
      }
    } else if (entry.attachment) {
      const url = URL.createObjectURL(entry.attachment);
      const link = document.createElement("a");
      link.href = url;
      link.download = entry.attachment_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const isImage = (fileName) => {
    if (!fileName) return false;
    const lower = fileName.toLowerCase();
    return lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg");
  };

  const getPreviewUrl = (entry) => {
    if (entry.attachment_path && isImage(entry.original_file_name || entry.attachment_path)) {
      return `/storage/${entry.attachment_path}`;
    }
    if (entry.attachment && isImage(entry.attachment.name)) {
      return URL.createObjectURL(entry.attachment);
    }
    return null;
  };

  const getAttachmentIcon = (entry) => {
    const fileName = entry.original_file_name || entry.attachment_name || entry.attachment_path || "";
    if (!fileName) return "/pdf_file.svg";

    let name = fileName;
    if (name.includes("/")) name = name.split("/").pop();

    const lower = name.toLowerCase();
    if (lower.endsWith(".pdf")) return "/pdf_file.svg";
    if (lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg"))
      return "/pn_file.svg";

    return "/pdf_file.svg";
  };

  const handleRemoveEntry = (index) => {
    if (!isEditMode) return;
    setConfirmAction({ type: "entry", index });
    setConfirmOpen(true);
  };

  const confirmRemoveEntry = () => {
    if (confirmAction?.type === "entry") {
      const newEntries = entries.filter((_, i) => i !== confirmAction.index);
      const newErrors = errors.filter((_, i) => i !== confirmAction.index);
      setEntries(newEntries);
      setErrors(newErrors);
    }
    setConfirmOpen(false);
    setConfirmAction(null);
  };

  const handleColorChange = (index, newColor) => {
    if (!isEditMode) return;
    const newEntries = [...entries];
    newEntries[index].color = newColor;

    // ✅ if switching away from leave, clear leave fields
    const isLeave =
      newColor === "#E64444" || newColor === "#FBBE80"; // on_leave or on_leave_not_filed
    if (!isLeave) {
      newEntries[index].leave_type = "";
      newEntries[index].leave_type_other = "";
    }

    setEntries(newEntries);
  };

  // ✅ Leave type change
  const handleLeaveTypeChange = (index, value) => {
    if (!isEditMode) return;
    const newEntries = [...entries];
    newEntries[index].leave_type = value;

    // reset "others" when not others
    if (value !== "Others") newEntries[index].leave_type_other = "";
    setEntries(newEntries);

    // clear errors for leave
    const newErrors = [...errors];
    if (newErrors[index]?.leave_type) {
      newErrors[index].leave_type = "";
      setErrors(newErrors);
    }
  };

  // ✅ Others (letters-only)
  const handleLeaveOtherChange = (index, value) => {
    if (!isEditMode) return;
    if (!isLettersOnly(value)) return;

    const newEntries = [...entries];
    newEntries[index].leave_type_other = value;
    setEntries(newEntries);

    const newErrors = [...errors];
    if (newErrors[index]?.leave_type_other) {
      newErrors[index].leave_type_other = "";
      setErrors(newErrors);
    }
  };

  const addNewEntryField = () => {
    if (!isEditMode) return;
    const newEntry = {
      id: crypto.randomUUID(),
      employee_id: "",
      name: "",
      remarks: "",
      color: defaultColor,

      // ✅ leave fields
      leave_type: "",
      leave_type_other: "",

      attachment: null,
      attachment_path: null,
      attachment_name: null,
      clear_attachment: false,
    };
    setEntries([...entries, newEntry]);
    setErrors([...errors, {}]);
  };

  const validateEntries = () => {
    const newErrors = entries.map((entry) => {
      const err = {};

      if (!entry.employee_id) {
        err.name = "Please select an employee";
      }

      // ✅ require leave type when On leave / On leave (not filed)
      const isLeave = entry.color === "#E64444" || entry.color === "#FBBE80";
      if (isLeave) {
        if (!entry.leave_type) {
          err.leave_type = "Please select a leave type";
        }
        if (entry.leave_type === "Others" && !entry.leave_type_other.trim()) {
          err.leave_type_other = "Please specify the leave type";
        }
      }

      return err;
    });

    setErrors(newErrors);
    return newErrors.every((err) => Object.keys(err).length === 0);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isEditMode) return;

    const isValid = validateEntries();
    if (!isValid) return;

    const selectedDateStr = selectedDate ? format(selectedDate, "yyyy-MM-dd") : null;

    const statusMap = {
      "#7F4F24": "on_duty",
      "#016630": "cto",
      "#E64444": "on_leave",
      "#4196E4": "auto_offset",
      "#FBBE80": "on_leave_not_filed",
      "#B4A7D6": "auto_offset_not_filed",
    };

    const validEntries = entries
      .filter((entry) => entry.employee_id)
      .map((entry) => ({
        ...entry,
        date: selectedDateStr,
        status: statusMap[entry.color] || "on_duty",
        clear_attachment: entry.clear_attachment || false,

        // ✅ send leave fields (backend should store these)
        leave_type: entry.leave_type || null,
        leave_type_other: entry.leave_type === "Others" ? entry.leave_type_other : null,
      }));

    if (validEntries.length > 0) {
      onSave(validEntries, editIndex);

      if (!entryToEdit) {
        setEntries([
          {
            id: crypto.randomUUID(),
            employee_id: "",
            name: "",
            remarks: "",
            color: defaultColor,

            leave_type: "",
            leave_type_other: "",

            attachment: null,
            attachment_path: null,
            attachment_name: null,
            clear_attachment: false,
          },
        ]);
        setErrors([]);
        setSearchTerm("");
      }

      onClose();
    }
  };

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.id &&
      emp.name &&
      emp.name.trim() !== "" &&
      !emp.name.toLowerCase().includes("extra") &&
      emp.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onRequestClose={onClose}
        shouldCloseOnOverlayClick={true}
        shouldCloseOnEsc={true}
        className="fixed inset-0 z-50 flex items-center justify-center outline-none p-6 sm:p-8 md:p-10 lg:p-12"
        overlayClassName="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 min-h-screen"
      >
        <div
          className="
            bg-white rounded-2xl shadow-2xl
            max-w-lg w-full
            border border-gray-200
            max-h-[90vh] overflow-hidden flex flex-col
          "
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative px-8 pt-8 pb-6 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900">
              {entryToEdit ? (isEditMode ? "Edit" : "View") : "Add"} entry for{" "}
              {selectedDate ? format(selectedDate, "MMM d, yyyy") : ""}
            </h2>

            {entryToEdit && !isEditMode && (
              <button
                onClick={() => setIsEditMode(true)}
                className="absolute top-8 right-8 text-gray-600 hover:text-[#F28920] transition-colors p-2 rounded-full hover:bg-gray-100"
                title="Edit entry"
              >
                <IconEdit size={28} stroke={2} />
              </button>
            )}
          </div>

          <div className="flex-1 px-8 py-10 overflow-y-auto">
            <form onSubmit={handleSubmit} className="space-y-8">
              {entries.map((entry, index) => {
                const isLeave = entry.color === "#E64444" || entry.color === "#FBBE80";

                return (
                  <div
                    key={entry.id}
                    className="pb-10 border-b border-gray-200 last:border-b-0 last:pb-0"
                  >
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Employee Name {entries.length > 1 ? `#${index + 1}` : ""}
                      </label>

                      {isEditMode && (
                        <div className="relative mb-2">
                          <IconSearch
                            size={20}
                            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"
                          />
                          <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search employee name..."
                            className="
                              w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-base
                              focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920]
                              transition-all duration-200 shadow-sm bg-white
                            "
                          />
                        </div>
                      )}

                      <select
                        value={entry.employee_id || ""}
                        onChange={(e) => handleEmployeeChange(index, e.target.value)}
                        disabled={!isEditMode}
                        className={`
                          w-full px-4 py-3 border rounded-lg text-base appearance-none
                          bg-white bg-no-repeat bg-right pr-10
                          focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920]
                          transition-all duration-200 shadow-sm cursor-pointer
                          ${isEditMode ? "border-gray-300 hover:border-[#F28920]" : "bg-gray-100 cursor-not-allowed text-gray-600"}
                          ${errors[index]?.name ? "border-red-500" : ""}
                        `}
                        style={{
                          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E")`,
                          backgroundSize: "1.5em",
                        }}
                        size={isEditMode && searchTerm ? Math.min(filteredEmployees.length + 1, 10) : undefined}
                      >
                        <option value="" disabled>
                          {entry.employee_id ? entry.name : "Select employee..."}
                        </option>
                        {filteredEmployees.map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name}
                          </option>
                        ))}
                      </select>

                      {!isEditMode && entry.employee_id && (
                        <p className="mt-2 text-base text-gray-900 font-medium">
                          Selected: {entry.name}
                        </p>
                      )}

                      {errors[index]?.name && isEditMode && (
                        <p className="mt-2 text-sm text-red-600">{errors[index].name}</p>
                      )}
                    </div>

                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Remarks (Optional)
                      </label>
                      <input
                        type="text"
                        value={entry.remarks}
                        onChange={(e) => handleRemarksChange(index, e.target.value)}
                        disabled={!isEditMode}
                        className={`
                          w-full px-5 py-3 border border-gray-300 rounded-lg text-base
                          focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920]
                          transition-all duration-200 shadow-sm
                          ${isEditMode ? "bg-white cursor-text" : "bg-gray-100 cursor-not-allowed text-gray-600"}
                        `}
                        placeholder="Enter remarks..."
                      />
                    </div>

                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Status
                      </label>
                      <div className="flex flex-wrap gap-3">
                        {STATUS_OPTIONS.map((option) => {
                          const isSelected = entry.color === option.color;
                          return (
                            <button
                              key={option.color}
                              type="button"
                              onClick={() => isEditMode && handleColorChange(index, option.color)}
                              disabled={!isEditMode}
                              className={`
                                px-5 py-2 text-sm font-medium text-white rounded-full shadow-sm
                                transition-all duration-200 cursor-pointer min-w-40
                                ${isEditMode ? "" : "opacity-70 cursor-not-allowed"}
                                ${isSelected
                                  ? "ring-2 ring-offset-2 ring-black scale-105 border-2 border-white"
                                  : "hover:scale-105 hover:ring-2 hover:ring-[#F28920]/50"}
                              `}
                              style={{ backgroundColor: option.color }}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ✅ NEW: Leave Type section */}
                    {isLeave && (
                      <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Type of Leave <span className="text-red-500">*</span>
                        </label>

                        {isEditMode ? (
                          <>
                            <select
                              value={entry.leave_type || ""}
                              onChange={(e) => handleLeaveTypeChange(index, e.target.value)}
                              className={`
                                w-full px-4 py-3 border rounded-lg text-base appearance-none
                                bg-white bg-no-repeat bg-right pr-10
                                focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920]
                                transition-all duration-200 shadow-sm cursor-pointer
                                border-gray-300 hover:border-[#F28920]
                                ${errors[index]?.leave_type ? "border-red-500" : ""}
                              `}
                              style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E")`,
                                backgroundSize: "1.5em",
                              }}
                            >
                              <option value="" disabled>
                                Select leave type...
                              </option>
                              {LEAVE_TYPES.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>

                            {errors[index]?.leave_type && (
                              <p className="mt-2 text-sm text-red-600">{errors[index].leave_type}</p>
                            )}

                            {entry.leave_type === "Others" && (
                              <div className="mt-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                  Please specify <span className="text-red-500">*</span>
                                </label>
                                <input
                                  type="text"
                                  value={entry.leave_type_other || ""}
                                  onChange={(e) => handleLeaveOtherChange(index, e.target.value)}
                                  className={`
                                    w-full px-5 py-3 border border-gray-300 rounded-lg text-base
                                    focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920]
                                    transition-all duration-200 shadow-sm bg-white
                                    ${errors[index]?.leave_type_other ? "border-red-500" : ""}
                                  `}
                                  placeholder="Type leave name (letters only)..."
                                />
                                {errors[index]?.leave_type_other && (
                                  <p className="mt-2 text-sm text-red-600">
                                    {errors[index].leave_type_other}
                                  </p>
                                )}
                                <p className="mt-1 text-xs text-gray-400">
                                  Letters only (spaces, hyphen, apostrophe allowed).
                                </p>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-900">
                            {entry.leave_type === "Others"
                              ? entry.leave_type_other || "Others"
                              : entry.leave_type || "—"}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mb-8">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Attachment (Optional)
                      </label>

                      {entry.attachment_path || entry.attachment ? (
                        <div className="border border-gray-300 rounded-lg p-5 bg-gray-50 hover:bg-gray-100 transition-colors shadow-sm">
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4 flex-1 min-w-0">
                              <div className="w-12 h-12 shrink-0">
                                {getPreviewUrl(entry) ? (
                                  <img
                                    src={getPreviewUrl(entry)}
                                    alt="Preview"
                                    className="w-full h-full object-cover rounded-md"
                                    onError={(e) => {
                                      e.target.src = getAttachmentIcon(entry.attachment_name || entry.attachment_path);
                                      e.target.className = "w-full h-full";
                                    }}
                                  />
                                ) : (
                                  <img
                                    src={getAttachmentIcon(entry.attachment_name || entry.attachment_path)}
                                    alt="Attachment"
                                    className="w-full h-full"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="text-base font-medium text-gray-900 truncate">
                                  {entry.original_file_name ||
                                    entry.attachment_name ||
                                    (entry.attachment_path ? entry.attachment_path.split("/").pop() : "")}
                                </p>
                                <p className="text-sm text-gray-500 mt-1">
                                  {entry.attachment ? "New file (not saved yet)" : "Saved file"}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-6">
                              <button
                                type="button"
                                onClick={() => handleDownloadFile(index)}
                                className="text-base font-medium text-[#F28920] hover:text-[#E07A1A] transition-colors cursor-pointer"
                              >
                                Download
                              </button>
                              {isEditMode && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFile(index)}
                                  className="text-base font-medium text-red-600 hover:text-red-800 transition-colors cursor-pointer"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : isEditMode ? (
                        <div
                          className={`
                            border-2 border-dashed border-gray-300 rounded-lg p-8 text-center
                            cursor-pointer hover:border-[#F28920] transition-colors
                          `}
                          onClick={() => fileInputRefs.current[index]?.click()}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                              handleFileChange(index, { target: { files: e.dataTransfer.files } });
                            }
                          }}
                        >
                          <img src="/upload.svg" alt="Upload" className="w-16 h-16 mx-auto mb-4 opacity-70" />
                          <p className="text-base text-gray-600">Select a file or drag and drop</p>
                          <p className="text-sm text-gray-400 mt-2">PDF, JPEG, PNG (max 10MB)</p>
                          <input
                            ref={(el) => (fileInputRefs.current[index] = el)}
                            type="file"
                            accept="image/jpeg,image/png,application/pdf"
                            className="hidden"
                            onChange={(e) => handleFileChange(index, e)}
                          />
                        </div>
                      ) : (
                        <div className="text-sm text-gray-500 italic bg-gray-50 p-6 rounded-lg border border-gray-300 text-center">
                          No attachment added
                        </div>
                      )}
                    </div>

                    {entries.length > 1 && isEditMode && (
                      <button
                        type="button"
                        onClick={() => handleRemoveEntry(index)}
                        className="text-sm text-red-600 hover:text-red-800 transition-colors"
                      >
                        Remove this entry
                      </button>
                    )}
                  </div>
                );
              })}

              {!entryToEdit && isEditMode && (
                <button
                  type="button"
                  onClick={addNewEntryField}
                  className="text-sm font-medium text-[#F28920] hover:text-[#E07A1A] transition-colors"
                >
                  + Add another entry
                </button>
              )}
            </form>
          </div>

          <div className="px-8 py-6 border-t border-gray-200 flex justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="
                px-8 py-3 text-gray-700 font-medium rounded-lg
                hover:bg-gray-100 hover:text-gray-900 transition-colors
              "
            >
              {isEditMode ? "Cancel" : "Close"}
            </button>

            {isEditMode && (
              <button
                type="button"
                onClick={handleSubmit}
                className="
                  px-10 py-3 bg-[#F28920] text-white font-medium rounded-lg
                  hover:bg-[#E07A1A] transition-colors shadow-md
                "
              >
                {entryToEdit ? "Update" : "Add"}
              </button>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={confirmOpen}
        onRequestClose={() => setConfirmOpen(false)}
        className="fixed inset-0 flex items-center justify-center p-4 outline-none z-50"
        overlayClassName="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
      >
        <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-8 border border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Confirm Removal</h3>
          <p className="text-base text-gray-600 mb-6">
            {confirmAction?.type === "attachment"
              ? "Are you sure you want to remove this attachment? This action cannot be undone."
              : "Are you sure you want to remove this entry? This action cannot be undone."}
          </p>
          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="
                px-6 py-3 text-gray-700 font-medium rounded-lg
                hover:bg-gray-100 hover:text-gray-900 transition-colors
              "
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmAction?.type === "attachment") confirmRemoveFile();
                else if (confirmAction?.type === "entry") confirmRemoveEntry();
              }}
              className="
                px-8 py-3 bg-red-600 text-white font-medium rounded-lg
                hover:bg-red-700 transition-colors shadow-md
              "
            >
              Remove
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
