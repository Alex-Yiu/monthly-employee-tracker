// src/Modals/AddEntryModal.jsx
import React, { useState, useEffect, useRef, useMemo, useContext } from "react";
import Modal from "react-modal";
import { format } from "date-fns";
import {
  IconEdit,
  IconSearch,
  IconTrash,
  IconPlus,
  IconPencil,
  IconBellRinging,
} from "@tabler/icons-react";
import api from "../api/axios";
import Toast from "../Components/Toast";
import { AuthContext } from "../context/AuthContext";

Modal.setAppElement("#root");

const STATUS_OPTIONS = [
  { label: "On duty", color: "#7F4F24" },
  { label: "CTO", color: "#016630" },
  { label: "On leave", color: "#E64444" },
  { label: "Auto-offset", color: "#4196E4" },
  { label: "Leave (not filed)", color: "#FBBE80" },
  { label: "Auto-offset (not filed)", color: "#B4A7D6" },
];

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

const isLettersOnly = (value) => /^[a-zA-Z\s\-']*$/.test(value);

const prettyHolidayType = (t) => {
  const map = { company: "Company", special: "Special", other: "Other" };
  return map[t] || "Company";
};

// ✅ alert styling helpers
const ALERT_COLORS = {
  blue: "#4196E4",
  red: "#E64444",
};

const prettyAlertType = (t) => (t === "red" ? "Red" : "Blue");

// ✅ Planned Forced Leave constants
const PL_STATUS = "planned_forced_leave";
const PL_FILL = "#F8E8E8";
const PL_STROKE = "#FFA8A8";

export default function AddEntryModal({
  isOpen,
  onClose,

  // entries props
  onSave,
  selectedDate,
  entryToEdit = null,
  editIndex = null,
  employees = [],

  // tabs + holidays props
  initialTab = "entries", // "entries" | "holidays" | "alerts" | "planned"
  canManageHolidays = true,
  holidays = [],
  onCreateHoliday,
  onDeleteHoliday,
  onUpdateHoliday,
  onHolidayChanged,

  // alerts props
  canManageAlerts = true,
  alerts = [],
  onCreateAlert,
  onDeleteAlert,
  onUpdateAlert,
  onAlertChanged,

  // planned leave props
  plannedLeaves = [], // entries for selected day with status planned_forced_leave
  onPlChanged, // refresh month entries
  plannedOnly = false, // employee mode (only show planned leave tab + UI)

  // current user passed from tracker (optional)
  currentUser = null,
}) {
  const { user: ctxUser, isAdmin } = useContext(AuthContext);
  const user = currentUser || ctxUser;

  const defaultColor = STATUS_OPTIONS[0].color;

  // choose initial tab correctly for employee planned-only
  const computedInitialTab = plannedOnly ? "planned" : initialTab;
  const [activeTab, setActiveTab] = useState(computedInitialTab);

  // =========================================================
  // TOAST
  // =========================================================
  const [toast, setToast] = useState({ type: "success", message: "" });
  const showToast = (type, message) => setToast({ type, message });
  const clearToast = () => setToast({ type: "success", message: "" });

  // =========================================================
  // HOLIDAYS (state)
  // =========================================================
  const canCreateHoliday = !!canManageHolidays;

  const selectedDateStr = selectedDate ? format(selectedDate, "yyyy-MM-dd") : "";
  const [holidayDate, setHolidayDate] = useState(selectedDateStr);
  const [holidayName, setHolidayName] = useState("");
  const [holidayType, setHolidayType] = useState("company");
  const [holidayError, setHolidayError] = useState("");
  const [holidayBusy, setHolidayBusy] = useState(false);

  const [editingHolidayId, setEditingHolidayId] = useState(null);
  const [editHolidayName, setEditHolidayName] = useState("");
  const [editHolidayType, setEditHolidayType] = useState("company");

  // =========================================================
  // ALERTS (state)
  // =========================================================
  const canCreateAlert = !!canManageAlerts;

  const [alertDate, setAlertDate] = useState(selectedDateStr);
  const [alertType, setAlertType] = useState("blue"); // blue|red
  const [alertRemarks, setAlertRemarks] = useState("");
  const [alertError, setAlertError] = useState("");
  const [alertBusy, setAlertBusy] = useState(false);

  const [editingAlertId, setEditingAlertId] = useState(null);
  const [editAlertType, setEditAlertType] = useState("blue");
  const [editAlertRemarks, setEditAlertRemarks] = useState("");

  // =========================================================
  // ✅ PLANNED FORCED LEAVE (state)
  // =========================================================
  const [plDate, setPlDate] = useState(selectedDateStr);
  const [plRemarks, setPlRemarks] = useState("");
  const [plBusy, setPlBusy] = useState(false);
  const [plError, setPlError] = useState("");

  const [editingPlId, setEditingPlId] = useState(null);
  const [editPlRemarks, setEditPlRemarks] = useState("");

  // =========================================================
  // ENTRIES (existing)
  // =========================================================
  const [entries, setEntries] = useState(() => {
    if (entryToEdit) {
      return [
        {
          id: entryToEdit.id || crypto.randomUUID(),
          employee_id: entryToEdit.employee_id || "",
          name: entryToEdit.name || "",
          remarks: entryToEdit.remarks || "",
          color: entryToEdit.color || defaultColor,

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
          original_file_name: entryToEdit.original_file_name || null,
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

        leave_type: "",
        leave_type_other: "",

        attachment: null,
        attachment_path: null,
        attachment_name: null,
        clear_attachment: false,
        original_file_name: null,
      },
    ];
  });

  const [errors, setErrors] = useState([]);
  const [isEditMode, setIsEditMode] = useState(!entryToEdit);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const fileInputRefs = useRef([]);
  const [searchTerm, setSearchTerm] = useState("");

  // =========================================================
  // reset on open
  // =========================================================
  useEffect(() => {
    if (!isOpen) return;

    setActiveTab(plannedOnly ? "planned" : computedInitialTab);

    // Entries reset
    if (entryToEdit) {
      setEntries([
        {
          id: entryToEdit.id || crypto.randomUUID(),
          employee_id: entryToEdit.employee_id || "",
          name: entryToEdit.name || "",
          remarks: entryToEdit.remarks || "",
          color: entryToEdit.color || defaultColor,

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
          original_file_name: entryToEdit.original_file_name || null,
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

          leave_type: "",
          leave_type_other: "",

          attachment: null,
          attachment_path: null,
          attachment_name: null,
          clear_attachment: false,
          original_file_name: null,
        },
      ]);
      setErrors([]);
      setIsEditMode(true);
    }

    // Holiday reset
    setHolidayError("");
    setHolidayBusy(false);
    setHolidayName("");
    setHolidayType("company");
    setHolidayDate(selectedDate ? format(selectedDate, "yyyy-MM-dd") : "");

    setEditingHolidayId(null);
    setEditHolidayName("");
    setEditHolidayType("company");

    // Alert reset
    setAlertError("");
    setAlertBusy(false);
    setAlertType("blue");
    setAlertRemarks("");
    setAlertDate(selectedDate ? format(selectedDate, "yyyy-MM-dd") : "");

    setEditingAlertId(null);
    setEditAlertType("blue");
    setEditAlertRemarks("");

    // ✅ PL reset
    setPlError("");
    setPlBusy(false);
    setPlDate(selectedDate ? format(selectedDate, "yyyy-MM-dd") : "");
    setPlRemarks("");
    setEditingPlId(null);
    setEditPlRemarks("");

    clearToast();
  }, [isOpen, computedInitialTab, entryToEdit, defaultColor, selectedDate, plannedOnly]);

  useEffect(() => {
    if (!isOpen) return;
    const d = selectedDate ? format(selectedDate, "yyyy-MM-dd") : "";
    setHolidayDate(d);
    setAlertDate(d);
    setPlDate(d);
  }, [selectedDate, isOpen]);

  // =========================================================
  // ENTRIES helpers
  // =========================================================
  const filteredEmployees = useMemo(() => {
    return employees.filter(
      (emp) =>
        emp.id &&
        emp.name &&
        emp.name.trim() !== "" &&
        !emp.name.toLowerCase().includes("extra") &&
        emp.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [employees, searchTerm]);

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
        showToast("error", "Download failed.");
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
    const fileName =
      entry.original_file_name || entry.attachment_name || entry.attachment_path || "";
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

    const isLeave = newColor === "#E64444" || newColor === "#FBBE80";
    if (!isLeave) {
      newEntries[index].leave_type = "";
      newEntries[index].leave_type_other = "";
    }
    setEntries(newEntries);
  };

  const handleLeaveTypeChange = (index, value) => {
    if (!isEditMode) return;
    const newEntries = [...entries];
    newEntries[index].leave_type = value;
    if (value !== "Others") newEntries[index].leave_type_other = "";
    setEntries(newEntries);

    const newErrors = [...errors];
    if (newErrors[index]?.leave_type) {
      newErrors[index].leave_type = "";
      setErrors(newErrors);
    }
  };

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
      leave_type: "",
      leave_type_other: "",
      attachment: null,
      attachment_path: null,
      attachment_name: null,
      clear_attachment: false,
      original_file_name: null,
    };
    setEntries([...entries, newEntry]);
    setErrors([...errors, {}]);
  };

  const validateEntries = () => {
    const newErrors = entries.map((entry) => {
      const err = {};
      if (!entry.employee_id) err.name = "Select an employee.";
      const isLeave = entry.color === "#E64444" || entry.color === "#FBBE80";
      if (isLeave) {
        if (!entry.leave_type) err.leave_type = "Select leave type.";
        if (entry.leave_type === "Others" && !entry.leave_type_other.trim()) {
          err.leave_type_other = "Please specify.";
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

    const selectedDateStrLocal = selectedDate ? format(selectedDate, "yyyy-MM-dd") : null;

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
        date: selectedDateStrLocal,
        status: statusMap[entry.color] || "on_duty",
        clear_attachment: entry.clear_attachment || false,
        leave_type: entry.leave_type || null,
        leave_type_other: entry.leave_type === "Others" ? entry.leave_type_other : null,
      }));

    if (validEntries.length > 0) {
      onSave(validEntries, editIndex);
      onClose();
    }
  };

  // =========================================================
  // HOLIDAY actions
  // =========================================================
  const handleCreateHoliday = async () => {
    setHolidayError("");

    const name = holidayName.trim();
    if (!name) {
      setHolidayError("Holiday name is required.");
      return;
    }

    if (!holidayDate) {
      setHolidayError("Select a date.");
      return;
    }

    try {
      setHolidayBusy(true);

      const payload = { date: holidayDate, name, type: holidayType };

      if (typeof onCreateHoliday === "function") {
        await onCreateHoliday(payload);
      } else {
        await api.post("/holidays", payload);
      }

      setHolidayName("");
      setHolidayType("company");

      showToast("success", `Holiday saved: ${name} (${holidayDate})`);
      await onHolidayChanged?.();
    } catch (err) {
      console.error("Create holiday failed:", err);
      setHolidayError(err?.response?.data?.message || "Failed to add holiday.");
      showToast("error", err?.response?.data?.message || "Failed to add holiday.");
    } finally {
      setHolidayBusy(false);
    }
  };

  const handleDeleteHoliday = async (holidayId, holidayNameForToast = "Holiday") => {
    if (!holidayId) return;
    try {
      setHolidayBusy(true);

      if (typeof onDeleteHoliday === "function") {
        await onDeleteHoliday(holidayId);
      } else {
        await api.delete(`/holidays/${holidayId}`);
      }

      if (editingHolidayId === holidayId) {
        setEditingHolidayId(null);
        setEditHolidayName("");
        setEditHolidayType("company");
      }

      showToast("success", `Holiday removed: ${holidayNameForToast}`);
      await onHolidayChanged?.();
    } catch (err) {
      console.error("Delete holiday failed:", err);
      showToast("error", err?.response?.data?.message || "Failed to delete holiday.");
    } finally {
      setHolidayBusy(false);
    }
  };

  const startEditHoliday = (h) => {
    setEditingHolidayId(h.id);
    setEditHolidayName(h.name || "");
    setEditHolidayType(h.type || "company");
  };

  const cancelEditHoliday = () => {
    setEditingHolidayId(null);
    setEditHolidayName("");
    setEditHolidayType("company");
  };

  const saveEditHoliday = async (h) => {
    if (!h?.id) return;
    const newName = editHolidayName.trim();
    if (!newName) {
      showToast("error", "Holiday name is required.");
      return;
    }

    try {
      setHolidayBusy(true);

      const payload = { name: newName, type: editHolidayType };

      if (typeof onUpdateHoliday === "function") {
        await onUpdateHoliday(h.id, payload);
      } else {
        await api.put(`/holidays/${h.id}`, payload);
      }

      showToast("success", `Holiday updated: ${newName}`);
      cancelEditHoliday();
      await onHolidayChanged?.();
    } catch (err) {
      console.error("Update holiday failed:", err);
      showToast("error", err?.response?.data?.message || "Failed to update holiday.");
    } finally {
      setHolidayBusy(false);
    }
  };

  // =========================================================
  // ALERT actions
  // =========================================================
  const handleCreateAlert = async () => {
    setAlertError("");

    if (!alertDate) {
      setAlertError("Select a date.");
      return;
    }

    if (!alertType) {
      setAlertError("Select alert type.");
      return;
    }

    try {
      setAlertBusy(true);

      const payload = {
        date: alertDate,
        type: alertType,
        remarks: alertRemarks?.trim() || null,
      };

      if (typeof onCreateAlert === "function") {
        await onCreateAlert(payload);
      } else {
        await api.post("/alerts", payload);
      }

      setAlertType("blue");
      setAlertRemarks("");

      showToast("success", `Alert saved: ${prettyAlertType(payload.type)} (${payload.date})`);
      await onAlertChanged?.();
    } catch (err) {
      console.error("Create alert failed:", err);
      const msg = err?.response?.data?.message || "Failed to add alert.";
      setAlertError(msg);
      showToast("error", msg);
    } finally {
      setAlertBusy(false);
    }
  };

  const handleDeleteAlert = async (alertId) => {
    if (!alertId) return;
    try {
      setAlertBusy(true);

      if (typeof onDeleteAlert === "function") {
        await onDeleteAlert(alertId);
      } else {
        await api.delete(`/alerts/${alertId}`);
      }

      if (editingAlertId === alertId) {
        setEditingAlertId(null);
        setEditAlertType("blue");
        setEditAlertRemarks("");
      }

      showToast("success", "Alert removed.");
      await onAlertChanged?.();
    } catch (err) {
      console.error("Delete alert failed:", err);
      showToast("error", err?.response?.data?.message || "Failed to delete alert.");
    } finally {
      setAlertBusy(false);
    }
  };

  const startEditAlert = (a) => {
    setEditingAlertId(a.id);
    setEditAlertType(a.type || "blue");
    setEditAlertRemarks(a.remarks || "");
  };

  const cancelEditAlert = () => {
    setEditingAlertId(null);
    setEditAlertType("blue");
    setEditAlertRemarks("");
  };

  const saveEditAlert = async (a) => {
    if (!a?.id) return;

    try {
      setAlertBusy(true);

      const payload = {
        type: editAlertType,
        remarks: editAlertRemarks?.trim() || null,
      };

      if (typeof onUpdateAlert === "function") {
        await onUpdateAlert(a.id, payload);
      } else {
        await api.put(`/alerts/${a.id}`, payload);
      }

      showToast("success", `Alert updated: ${prettyAlertType(payload.type)}`);
      cancelEditAlert();
      await onAlertChanged?.();
    } catch (err) {
      console.error("Update alert failed:", err);
      showToast("error", err?.response?.data?.message || "Failed to update alert.");
    } finally {
      setAlertBusy(false);
    }
  };

  // =========================================================
  // ✅ PLANNED FORCED LEAVE actions (create/edit/delete)
  // =========================================================
  const canEditPl = (pl) => {
    if (isAdmin) return true;
    return !!pl?.created_by && pl.created_by === user?.id;
  };

  const handleCreatePl = async () => {
    setPlError("");

    if (!plDate) {
      setPlError("Select a date.");
      return;
    }

    try {
      setPlBusy(true);

      // ✅ NEW: use backend endpoint (backend resolves employee match)
      await api.post("/planned-forced-leaves", {
        date: plDate,
        remarks: plRemarks?.trim() || null,
      });

      showToast("success", "Planned Forced Leave saved.");
      setPlRemarks("");
      setEditingPlId(null);
      setEditPlRemarks("");
      await onPlChanged?.();
    } catch (err) {
      console.error("Create PL failed:", err);
      const msg =
        err?.response?.data?.message || err?.response?.data || "Failed to add planned leave.";
      setPlError(typeof msg === "string" ? msg : "Failed to add planned leave.");
      showToast("error", typeof msg === "string" ? msg : "Failed to add planned leave.");
    } finally {
      setPlBusy(false);
    }
  };

  const startEditPl = (pl) => {
    setEditingPlId(pl.id);
    setEditPlRemarks(pl.remarks || "");
  };

  const cancelEditPl = () => {
    setEditingPlId(null);
    setEditPlRemarks("");
  };

  const saveEditPl = async (pl) => {
    if (!pl?.id) return;

    try {
      setPlBusy(true);

      await api.put(`/planned-forced-leaves/${pl.id}`, {
        remarks: editPlRemarks?.trim() || null,
      });

      showToast("success", "Updated.");
      cancelEditPl();
      await onPlChanged?.();
    } catch (err) {
      console.error("Update PL failed:", err);
      showToast("error", err?.response?.data?.message || "Failed to update.");
    } finally {
      setPlBusy(false);
    }
  };

  const deletePl = async (pl) => {
    if (!pl?.id) return;

    try {
      setPlBusy(true);
      await api.delete(`/planned-forced-leaves/${pl.id}`);
      showToast("success", "Removed.");
      cancelEditPl();
      await onPlChanged?.();
    } catch (err) {
      console.error("Delete PL failed:", err);
      showToast("error", err?.response?.data?.message || "Failed to delete.");
    } finally {
      setPlBusy(false);
    }
  };

  // =========================================================
  // UI helpers
  // =========================================================
  const titleDate = selectedDate ? format(selectedDate, "MMM d, yyyy") : "";
  const selectedDayCount = Array.isArray(holidays) ? holidays.length : 0;
  const selectedAlertCount = Array.isArray(alerts) ? alerts.length : 0;
  const selectedPlCount = Array.isArray(plannedLeaves) ? plannedLeaves.length : 0;

  const tabs = useMemo(() => {
    if (plannedOnly) return [{ key: "planned", label: "Planned Forced Leave" }];
    return [
      { key: "entries", label: "Entries" },
      { key: "holidays", label: "Holidays" },
      { key: "alerts", label: "Alerts" },
      { key: "planned", label: "Planned Forced Leave" },
    ];
  }, [plannedOnly]);

  // ✅ small PL pill used in Month Manager
  const PlPill = ({ text }) => (
    <div
      className="inline-flex items-center gap-2 px-5 py-2 rounded-full border-2"
      style={{
        backgroundColor: PL_FILL,
        borderColor: PL_STROKE,
        color: "#000",
      }}
    >
      <span className="font-semibold">PL:</span>
      <span className="font-normal">{text || "—"}</span>
    </div>
  );

  return (
    <>
      <Toast type={toast.type} message={toast.message} onClose={clearToast} />

      <Modal
        isOpen={isOpen}
        onRequestClose={onClose}
        shouldCloseOnOverlayClick
        shouldCloseOnEsc
        className="fixed inset-0 z-50 flex items-center justify-center outline-none p-6 sm:p-8 md:p-10 lg:p-12"
        overlayClassName="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 min-h-screen"
      >
        <div
          className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-gray-200 max-h-[90vh] overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* HEADER */}
          <div className="relative px-8 pt-8 pb-5 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900">
              {plannedOnly
                ? "Planned Forced Leave"
                : entryToEdit
                ? isEditMode
                  ? "Edit"
                  : "View"
                : "Add"}{" "}
              • {titleDate}
            </h2>

            {/* TABS */}
            <div className="mt-4 flex gap-2 flex-wrap">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                    activeTab === t.key
                      ? "bg-[#F28920] text-white border-[#F28920]"
                      : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {t.label}
                  {t.key === "holidays" && !plannedOnly && (
                    <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold rounded-full bg-black/10">
                      {selectedDayCount}
                    </span>
                  )}
                  {t.key === "alerts" && !plannedOnly && (
                    <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold rounded-full bg-black/10">
                      {selectedAlertCount}
                    </span>
                  )}
                  {t.key === "planned" && (
                    <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold rounded-full bg-black/10">
                      {selectedPlCount}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Edit icon for entries tab only (admin full mode) */}
            {entryToEdit && !isEditMode && activeTab === "entries" && !plannedOnly && (
              <button
                onClick={() => setIsEditMode(true)}
                className="absolute top-8 right-8 text-gray-600 hover:text-[#F28920] transition-colors p-2 rounded-full hover:bg-gray-100"
                title="Edit entry"
              >
                <IconEdit size={28} stroke={2} />
              </button>
            )}
          </div>

          <div className="flex-1 px-8 py-8 overflow-y-auto">
            {/* =========================================================
                ✅ TAB: PLANNED FORCED LEAVE (CLEAN)
               ========================================================= */}
            {activeTab === "planned" && (
              <div className="space-y-4">
                {/* Selected day list */}
                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-gray-900">{titleDate}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{selectedPlCount} item(s)</p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    {Array.isArray(plannedLeaves) && plannedLeaves.length > 0 ? (
                      plannedLeaves.map((pl) => {
                        const isEditing = editingPlId === pl.id;
                        const allowEdit = canEditPl(pl);

                        return (
                          <div
                            key={pl.id}
                            className={`rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 ${
                              isEditing ? "space-y-4" : "flex items-start justify-between gap-3"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              {!isEditing ? (
                                <>
                                  <div
                                    className="inline-flex items-center gap-2 px-5 py-2 rounded-full border-2 text-base"
                                    style={{
                                      backgroundColor: PL_FILL,
                                      borderColor: PL_STROKE,
                                      color: "#000",
                                    }}
                                  >
                                    <span className="font-semibold">PL:</span>
                                    <span className="font-normal truncate">{pl.name}</span>
                                  </div>

                                  {pl.remarks ? (
                                    <p className="text-sm text-gray-700 mt-2">{pl.remarks}</p>
                                  ) : null}
                                </>
                              ) : (
                                <>
                                  <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                                      Remarks
                                    </label>
                                    <input
                                      value={editPlRemarks}
                                      onChange={(e) => setEditPlRemarks(e.target.value)}
                                      disabled={plBusy}
                                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                                      focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                                      placeholder="Optional..."
                                    />
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                    <button
                                      type="button"
                                      disabled={plBusy}
                                      onClick={() => saveEditPl(pl)}
                                      className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-white bg-[#F28920]
                                      hover:bg-[#E07A1A] transition disabled:opacity-60"
                                    >
                                      Save
                                    </button>

                                    <button
                                      type="button"
                                      disabled={plBusy}
                                      onClick={cancelEditPl}
                                      className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-gray-700 border border-gray-300
                                      hover:bg-gray-100 transition disabled:opacity-60"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>

                            {!isEditing && (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={plBusy || !allowEdit}
                                  onClick={() => startEditPl(pl)}
                                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100 transition disabled:opacity-50"
                                  title={allowEdit ? "Edit" : "Not allowed"}
                                >
                                  <IconPencil size={18} />
                                </button>

                                <button
                                  type="button"
                                  disabled={plBusy || !allowEdit}
                                  onClick={() => deletePl(pl)}
                                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 transition disabled:opacity-50"
                                  title={allowEdit ? "Delete" : "Not allowed"}
                                >
                                  <IconTrash size={18} />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <div className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-4 text-sm text-gray-600 italic">
                        No items.
                      </div>
                    )}
                  </div>
                </div>

                {/* Create */}
                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Date</label>
                      <input
                        type="date"
                        value={plDate || ""}
                        onChange={(e) => setPlDate(e.target.value)}
                        disabled={plBusy}
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm
                        focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Employee</label>
                      <div className="w-full">
                        <PlPill text={user?.name} />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Remarks</label>
                      <input
                        value={plRemarks}
                        onChange={(e) => setPlRemarks(e.target.value)}
                        disabled={plBusy}
                        placeholder="Optional..."
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm
                        focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                      />
                    </div>

                    {plError ? (
                      <p className="sm:col-span-2 text-xs text-red-600">{plError}</p>
                    ) : null}

                    <div className="sm:col-span-2">
                      <button
                        type="button"
                        disabled={plBusy}
                        onClick={handleCreatePl}
                        className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl font-semibold
                        border transition disabled:opacity-60"
                        style={{
                          backgroundColor: "#F3F4F6",
                          borderColor: "#E5E7EB",
                          color: "#111827",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = PL_FILL;
                          e.currentTarget.style.borderColor = PL_STROKE;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = "#F3F4F6";
                          e.currentTarget.style.borderColor = "#E5E7EB";
                        }}
                      >
                        <IconPlus size={18} />
                        Add planned forced leave
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* =========================================================
                ✅ TAB: ALERTS (unchanged, but hidden in plannedOnly)
               ========================================================= */}
            {!plannedOnly && activeTab === "alerts" && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Selected day</h3>
                      <p className="text-sm text-gray-500 mt-1">{titleDate}</p>
                    </div>

                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                      {selectedAlertCount} alert(s)
                    </span>
                  </div>

                  <div className="mt-4 space-y-2">
                    {Array.isArray(alerts) && alerts.length > 0 ? (
                      alerts.map((a) => {
                        const isEditing = editingAlertId === a.id;
                        const badgeColor = ALERT_COLORS[a.type] || ALERT_COLORS.blue;

                        return (
                          <div
                            key={a.id}
                            className={`rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 ${
                              isEditing ? "space-y-4" : "flex items-start justify-between gap-3"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              {!isEditing ? (
                                <>
                                  <div className="flex items-center gap-2">
                                    <span
                                      className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border"
                                      style={{
                                        color: badgeColor,
                                        borderColor: `${badgeColor}55`,
                                        backgroundColor: `${badgeColor}12`,
                                      }}
                                    >
                                      <IconBellRinging size={14} />
                                      {prettyAlertType(a.type)} Alert
                                    </span>
                                  </div>

                                  <p className="text-sm text-gray-800 mt-2">
                                    {a.remarks || <span className="italic text-gray-500">No remarks</span>}
                                  </p>
                                </>
                              ) : (
                                <>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                                        Type
                                      </label>
                                      <select
                                        value={editAlertType}
                                        onChange={(e) => setEditAlertType(e.target.value)}
                                        disabled={alertBusy}
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white
                                        focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                                      >
                                        <option value="blue">Blue</option>
                                        <option value="red">Red</option>
                                      </select>
                                    </div>

                                    <div>
                                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                                        Remarks
                                      </label>
                                      <input
                                        value={editAlertRemarks}
                                        onChange={(e) => setEditAlertRemarks(e.target.value)}
                                        disabled={alertBusy}
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                                        focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                                        placeholder="Optional..."
                                      />
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                                    <button
                                      type="button"
                                      disabled={alertBusy}
                                      onClick={() => saveEditAlert(a)}
                                      className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-white bg-[#F28920]
                                      hover:bg-[#E07A1A] transition disabled:opacity-60"
                                    >
                                      Save
                                    </button>

                                    <button
                                      type="button"
                                      disabled={alertBusy}
                                      onClick={cancelEditAlert}
                                      className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-gray-700 border border-gray-300
                                      hover:bg-gray-100 transition disabled:opacity-60"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>

                            {canCreateAlert && !isEditing && (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={alertBusy}
                                  onClick={() => startEditAlert(a)}
                                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100 transition disabled:opacity-50"
                                  title="Edit"
                                >
                                  <IconPencil size={18} />
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  disabled={alertBusy}
                                  onClick={() => handleDeleteAlert(a.id)}
                                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 transition disabled:opacity-50"
                                  title="Delete"
                                >
                                  <IconTrash size={18} />
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <div className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-4 text-sm text-gray-600 italic">
                        No alerts for this day.
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Month manager</h3>
                      <p className="text-sm text-gray-500 mt-1">Add an alert to any date.</p>
                    </div>
                  </div>

                  {canCreateAlert ? (
                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Date</label>
                        <input
                          type="date"
                          value={alertDate || ""}
                          onChange={(e) => setAlertDate(e.target.value)}
                          disabled={alertBusy}
                          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm
                          focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                        />
                        <p className="mt-1 text-xs text-gray-400">Default is the selected day.</p>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Type</label>
                        <select
                          value={alertType}
                          onChange={(e) => setAlertType(e.target.value)}
                          disabled={alertBusy}
                          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm bg-white
                          focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                        >
                          <option value="blue">Blue</option>
                          <option value="red">Red</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Remarks</label>
                        <input
                          value={alertRemarks}
                          onChange={(e) => setAlertRemarks(e.target.value)}
                          disabled={alertBusy}
                          placeholder="Optional..."
                          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm
                          focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                        />
                      </div>

                      {alertError ? <p className="sm:col-span-2 text-sm text-red-600">{alertError}</p> : null}

                      <div className="sm:col-span-2">
                        <button
                          type="button"
                          disabled={alertBusy}
                          onClick={handleCreateAlert}
                          className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl font-semibold text-white
                          bg-[#F28920] hover:bg-[#E07A1A] transition disabled:opacity-60"
                        >
                          <IconPlus size={18} />
                          Add alert
                        </button>

                        <p className="mt-2 text-xs text-gray-400">
                          Only 1 alert per date. If it already exists, edit it in “Selected day”.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 text-sm text-gray-600 italic">View only. Admins can add/edit alerts.</div>
                  )}
                </div>
              </div>
            )}

            {/* =========================================================
                ✅ TAB: HOLIDAYS (unchanged, but hidden in plannedOnly)
               ========================================================= */}
            {!plannedOnly && activeTab === "holidays" && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Selected day</h3>
                      <p className="text-sm text-gray-500 mt-1">{titleDate}</p>
                    </div>

                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                      {selectedDayCount} holiday(s)
                    </span>
                  </div>

                  <div className="mt-4 space-y-2">
                    {Array.isArray(holidays) && holidays.length > 0 ? (
                      holidays.map((h) => {
                        const isEditingHoliday = editingHolidayId === h.id;
                        const isBlockedByAnotherEdit = !!editingHolidayId && editingHolidayId !== h.id;

                        return (
                          <div
                            key={h.id || `${h.name}-${h.date}`}
                            className={`rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 ${
                              isEditingHoliday ? "space-y-4" : "flex items-start justify-between gap-3"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              {!isEditingHoliday ? (
                                <>
                                  <p className="text-sm font-semibold text-gray-900 truncate">{h.name}</p>
                                  <p className="text-xs text-gray-500 mt-0.5">{prettyHolidayType(h.type)}</p>
                                </>
                              ) : (
                                <>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                      <label className="block text-xs font-semibold text-gray-600 mb-1">Name</label>
                                      <input
                                        value={editHolidayName}
                                        onChange={(e) => setEditHolidayName(e.target.value)}
                                        disabled={holidayBusy}
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                                        focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                                        placeholder="Holiday name"
                                      />
                                    </div>

                                    <div>
                                      <label className="block text-xs font-semibold text-gray-600 mb-1">Type</label>
                                      <select
                                        value={editHolidayType}
                                        onChange={(e) => setEditHolidayType(e.target.value)}
                                        disabled={holidayBusy}
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white
                                        focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                                      >
                                        <option value="company">Company</option>
                                        <option value="special">Special</option>
                                        <option value="other">Other</option>
                                      </select>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                                    <button
                                      type="button"
                                      disabled={holidayBusy}
                                      onClick={() => saveEditHoliday(h)}
                                      className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-white bg-[#F28920]
                                      hover:bg-[#E07A1A] transition disabled:opacity-60"
                                    >
                                      Save
                                    </button>

                                    <button
                                      type="button"
                                      disabled={holidayBusy}
                                      onClick={cancelEditHoliday}
                                      className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-gray-700 border border-gray-300
                                      hover:bg-gray-100 transition disabled:opacity-60"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>

                            {canCreateHoliday && !isEditingHoliday && (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={holidayBusy || isBlockedByAnotherEdit}
                                  onClick={() => startEditHoliday(h)}
                                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100 transition disabled:opacity-50"
                                  title="Edit"
                                >
                                  <IconPencil size={18} />
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  disabled={holidayBusy || isBlockedByAnotherEdit}
                                  onClick={() => handleDeleteHoliday(h.id, h.name)}
                                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 transition disabled:opacity-50"
                                  title="Delete"
                                >
                                  <IconTrash size={18} />
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <div className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-4 text-sm text-gray-600 italic">
                        No holidays for this day.
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Month manager</h3>
                      <p className="text-sm text-gray-500 mt-1">Add a holiday to any date.</p>
                    </div>
                  </div>

                  {canCreateHoliday ? (
                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Date</label>
                        <input
                          type="date"
                          value={holidayDate || ""}
                          onChange={(e) => setHolidayDate(e.target.value)}
                          disabled={holidayBusy}
                          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm
                          focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                        />
                        <p className="mt-1 text-xs text-gray-400">Default is the selected day.</p>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Type</label>
                        <select
                          value={holidayType}
                          onChange={(e) => setHolidayType(e.target.value)}
                          disabled={holidayBusy}
                          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm bg-white
                          focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                        >
                          <option value="company">Company</option>
                          <option value="special">Special</option>
                          <option value="other">Other</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Name</label>
                        <input
                          value={holidayName}
                          onChange={(e) => setHolidayName(e.target.value)}
                          disabled={holidayBusy}
                          placeholder='e.g. "Chinese New Year"'
                          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm
                          focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920] disabled:opacity-60"
                        />
                      </div>

                      {holidayError ? <p className="sm:col-span-2 text-sm text-red-600">{holidayError}</p> : null}

                      <div className="sm:col-span-2">
                        <button
                          type="button"
                          disabled={holidayBusy}
                          onClick={handleCreateHoliday}
                          className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl font-semibold text-white
                          bg-[#F28920] hover:bg-[#E07A1A] transition disabled:opacity-60"
                        >
                          <IconPlus size={18} />
                          Add holiday
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 text-sm text-gray-600 italic">View only. Admins can add/edit holidays.</div>
                  )}
                </div>
              </div>
            )}

            {/* =========================================================
                ✅ TAB: ENTRIES (unchanged, hidden for plannedOnly)
               ========================================================= */}
            {!plannedOnly && activeTab === "entries" && (
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* your entries code stays the same (unchanged) */}
                {entries.map((entry, index) => {
                  const isLeave = entry.color === "#E64444" || entry.color === "#FBBE80";

                  return (
                    <div key={entry.id} className="pb-10 border-b border-gray-200 last:border-b-0 last:pb-0">
                      {/* Employee */}
                      <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Employee {entries.length > 1 ? `#${index + 1}` : ""}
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
                              placeholder="Search..."
                              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-base
                              focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920]
                              transition-all duration-200 shadow-sm bg-white"
                            />
                          </div>
                        )}

                        <select
                          value={entry.employee_id || ""}
                          onChange={(e) => handleEmployeeChange(index, e.target.value)}
                          disabled={!isEditMode}
                          className={`w-full px-4 py-3 border rounded-lg text-base appearance-none
                            bg-white bg-no-repeat bg-right pr-10
                            focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920]
                            transition-all duration-200 shadow-sm cursor-pointer
                            ${
                              isEditMode
                                ? "border-gray-300 hover:border-[#F28920]"
                                : "bg-gray-100 cursor-not-allowed text-gray-600"
                            }
                            ${errors[index]?.name ? "border-red-500" : ""}
                          `}
                          style={{
                            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E")`,
                            backgroundSize: "1.5em",
                          }}
                          size={isEditMode && searchTerm ? Math.min(filteredEmployees.length + 1, 10) : undefined}
                        >
                          <option value="" disabled>
                            {entry.employee_id ? entry.name : "Select..."}
                          </option>
                          {filteredEmployees.map((emp) => (
                            <option key={emp.id} value={emp.id}>
                              {emp.name}
                            </option>
                          ))}
                        </select>

                        {errors[index]?.name && isEditMode && (
                          <p className="mt-2 text-sm text-red-600">{errors[index].name}</p>
                        )}
                      </div>

                      {/* Remarks */}
                      <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Remarks</label>
                        <input
                          type="text"
                          value={entry.remarks}
                          onChange={(e) => handleRemarksChange(index, e.target.value)}
                          disabled={!isEditMode}
                          className={`w-full px-5 py-3 border border-gray-300 rounded-lg text-base
                            focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920]
                            transition-all duration-200 shadow-sm
                            ${isEditMode ? "bg-white cursor-text" : "bg-gray-100 cursor-not-allowed text-gray-600"}
                          `}
                          placeholder="Optional..."
                        />
                      </div>

                      {/* Status */}
                      <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                        <div className="flex flex-wrap gap-3">
                          {STATUS_OPTIONS.map((option) => {
                            const isSelected = entry.color === option.color;
                            return (
                              <button
                                key={option.color}
                                type="button"
                                onClick={() => isEditMode && handleColorChange(index, option.color)}
                                disabled={!isEditMode}
                                className={`px-5 py-2 text-sm font-medium text-white rounded-full shadow-sm
                                  transition-all duration-200 cursor-pointer min-w-32
                                  ${isEditMode ? "" : "opacity-70 cursor-not-allowed"}
                                  ${
                                    isSelected
                                      ? "ring-2 ring-offset-2 ring-black scale-105 border-2 border-white"
                                      : "hover:scale-105 hover:ring-2 hover:ring-[#F28920]/50"
                                  }
                                `}
                                style={{ backgroundColor: option.color }}
                              >
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Leave Type */}
                      {isLeave && (
                        <div className="mb-6">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Leave type <span className="text-red-500">*</span>
                          </label>

                          {isEditMode ? (
                            <>
                              <select
                                value={entry.leave_type || ""}
                                onChange={(e) => handleLeaveTypeChange(index, e.target.value)}
                                className={`w-full px-4 py-3 border rounded-lg text-base appearance-none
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
                                  Select...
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
                                    Specify <span className="text-red-500">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    value={entry.leave_type_other || ""}
                                    onChange={(e) => handleLeaveOtherChange(index, e.target.value)}
                                    className={`w-full px-5 py-3 border border-gray-300 rounded-lg text-base
                                      focus:outline-none focus:ring-2 focus:ring-[#F28920] focus:border-[#F28920]
                                      transition-all duration-200 shadow-sm bg-white
                                      ${errors[index]?.leave_type_other ? "border-red-500" : ""}
                                    `}
                                    placeholder="Letters only..."
                                  />
                                  {errors[index]?.leave_type_other && (
                                    <p className="mt-2 text-sm text-red-600">{errors[index].leave_type_other}</p>
                                  )}
                                  <p className="mt-1 text-xs text-gray-400">
                                    Letters + spaces, hyphen, apostrophe.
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

                      {/* Attachment */}
                      <div className="mb-8">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Attachment</label>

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
                                        e.target.src = getAttachmentIcon(entry);
                                        e.target.className = "w-full h-full";
                                      }}
                                    />
                                  ) : (
                                    <img src={getAttachmentIcon(entry)} alt="Attachment" className="w-full h-full" />
                                  )}
                                </div>

                                <div className="min-w-0">
                                  <p className="text-base font-medium text-gray-900 truncate">
                                    {entry.original_file_name ||
                                      entry.attachment_name ||
                                      (entry.attachment_path ? entry.attachment_path.split("/").pop() : "")}
                                  </p>
                                  <p className="text-sm text-gray-500 mt-1">
                                    {entry.attachment ? "New file (not saved)" : "Saved file"}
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
                            className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-[#F28920] transition-colors"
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
                            <p className="text-base text-gray-600">Click or drop a file</p>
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
                            No file attached
                          </div>
                        )}
                      </div>

                      {entries.length > 1 && isEditMode && (
                        <button
                          type="button"
                          onClick={() => handleRemoveEntry(index)}
                          className="text-sm text-red-600 hover:text-red-800 transition-colors"
                        >
                          Remove entry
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
                    + Add another
                  </button>
                )}
              </form>
            )}
          </div>

          {/* FOOTER */}
          <div className="px-8 py-6 border-t border-gray-200 flex justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-8 py-3 text-gray-700 font-medium rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors"
            >
              Close
            </button>

            {/* Only show Add/Update button on Entries tab (admin full mode only) */}
            {!plannedOnly && activeTab === "entries" && isEditMode && (
              <button
                type="button"
                onClick={handleSubmit}
                className="px-10 py-3 bg-[#F28920] text-white font-medium rounded-lg hover:bg-[#E07A1A] transition-colors shadow-md"
              >
                {entryToEdit ? "Update" : "Add"}
              </button>
            )}
          </div>
        </div>
      </Modal>

      {/* Confirm modal */}
      <Modal
        isOpen={confirmOpen}
        onRequestClose={() => setConfirmOpen(false)}
        className="fixed inset-0 flex items-center justify-center p-4 outline-none z-50"
        overlayClassName="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
      >
        <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-8 border border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Confirm</h3>
          <p className="text-base text-gray-600 mb-6">
            {confirmAction?.type === "attachment" ? "Remove this file?" : "Remove this entry?"}
          </p>
          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="px-6 py-3 text-gray-700 font-medium rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmAction?.type === "attachment") confirmRemoveFile();
                else if (confirmAction?.type === "entry") confirmRemoveEntry();
              }}
              className="px-8 py-3 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors shadow-md"
            >
              Remove
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}