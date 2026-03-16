import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import {
  IconSearch,
  IconAdjustmentsHorizontal,
  IconTrash,
  IconX,
  IconCheck,
  IconEdit,
  IconBriefcase,
  IconCalendarEvent,
  IconShield,
  IconChevronDown,
  IconChevronUp,
} from "@tabler/icons-react";
import Navbar from "../Components/Navbar";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import Toast from "../Components/Toast";

const INITIAL_FORM = {
  first_name: "",
  middle_name: "",
  last_name: "",
  suffix: "",
  email: "",
  role: "employee",
  position: "",
  unit: "",
  section_head: "",
  regional_director: "",
};

const toTitleCase = (value = "") => {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b([a-zÀ-ÿ])([a-zÀ-ÿ'’-]*)/g, (_, first, rest) => {
      return first.toUpperCase() + rest;
    });
};

const normalizeNamePart = (value = "") => toTitleCase(value);
const normalizeFreeText = (value = "") => toTitleCase(value);

const normalizeSuffix = (value = "") => {
  const cleaned = value.trim();
  if (!cleaned) return "";
  return cleaned.toUpperCase().replace(/\s+/g, " ");
};

const normalizeEmail = (value = "") => value.trim().toLowerCase();

const normalizeFormData = (data) => ({
  ...data,
  first_name: normalizeNamePart(data.first_name),
  middle_name: normalizeNamePart(data.middle_name),
  last_name: normalizeNamePart(data.last_name),
  suffix: normalizeSuffix(data.suffix),
  email: normalizeEmail(data.email),
  position: normalizeFreeText(data.position),
  unit: normalizeFreeText(data.unit),
  section_head: normalizeFreeText(data.section_head),
  regional_director: normalizeFreeText(data.regional_director),
});

const buildFullName = (user) => {
  const fn = (user?.first_name || "").trim();
  const mn = (user?.middle_name || "").trim();
  const ln = (user?.last_name || "").trim();
  const sx = (user?.suffix || "").trim();

  const middleInitial = mn ? `${mn[0].toUpperCase()}.` : "";
  const base = [fn, middleInitial, ln].filter(Boolean).join(" ");
  return [base, sx].filter(Boolean).join(" ").trim() || user?.name || "Unknown User";
};

const getInitials = (user) => {
  const fn = (user?.first_name || "").trim();
  const ln = (user?.last_name || "").trim();
  const fallback = (user?.name || "").trim();

  const first = fn?.[0] || fallback?.[0] || "U";
  const last = ln?.[0] || fallback?.split(" ")[1]?.[0] || "";

  return `${first}${last}`.toUpperCase();
};

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const ReadField = ({ value, capitalize = false }) => (
  <div
    className={`flex min-h-12 items-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 ${
      capitalize ? "capitalize" : ""
    }`}
  >
    {value || "—"}
  </div>
);

const RecoveryStatusField = ({ value }) => (
  <div className="flex min-h-12 items-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800">
    {value}
  </div>
);

const roleBadgeClasses = {
  admin: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  employee: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
};

const avatarClasses = [
  "bg-teal-100 text-teal-700",
  "bg-pink-100 text-pink-700",
  "bg-violet-100 text-violet-700",
  "bg-amber-100 text-amber-700",
  "bg-sky-100 text-sky-700",
];

export default function Users() {
  const { user, loading, isAdmin } = useContext(AuthContext);

  const [users, setUsers] = useState([]);
  const [pageLoading, setPageLoading] = useState(true);

  const [selectedUser, setSelectedUser] = useState(null);
  const [tempData, setTempData] = useState(INITIAL_FORM);
  const [modalLoading, setModalLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [recoveryData, setRecoveryData] = useState({
    favorite_color_answer: "",
    pet_name_answer: "",
  });
  const [isRecoveryEditing, setIsRecoveryEditing] = useState(false);
  const [savingRecovery, setSavingRecovery] = useState(false);
  const [isRecoveryOpen, setIsRecoveryOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [showRoleFilter, setShowRoleFilter] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState({ type: "", message: "" });
  const showToast = (type, message) => setToast({ type, message });
  const closeToast = () => setToast({ type: "", message: "" });

  const searchInputRef = useRef(null);
  const firstInputRef = useRef(null);
  const filterRef = useRef(null);

  useEffect(() => {
    if (!loading && isAdmin) {
      fetchUsers();
    }
  }, [loading, isAdmin]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isTypingTarget = ["INPUT", "TEXTAREA", "SELECT"].includes(tag);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }

      if (e.key === "/" && !isTypingTarget) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }

      if (e.key === "Escape") {
        if (deleteTarget && !deleting) {
          setDeleteTarget(null);
          return;
        }

        if (selectedUser && !saving && !savingRecovery) {
          closeModal();
        }

        setShowRoleFilter(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedUser, saving, savingRecovery, deleteTarget, deleting]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setShowRoleFilter(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (selectedUser && isEditing) {
      const t = setTimeout(() => {
        firstInputRef.current?.focus();
      }, 80);

      return () => clearTimeout(t);
    }
  }, [selectedUser, isEditing]);

  const fetchUsers = async () => {
    setPageLoading(true);

    try {
      const res = await api.get("/users");
      setUsers(res.data || []);
    } catch (err) {
      showToast("error", err.response?.data?.message || "Failed to load users.");
    } finally {
      setPageLoading(false);
    }
  };

  const openUserModal = async (id) => {
    setSelectedUser({ id });
    setTempData(INITIAL_FORM);
    setModalLoading(true);
    setIsEditing(false);
    setIsRecoveryEditing(false);
    setIsRecoveryOpen(false);
    setRecoveryData({
      favorite_color_answer: "",
      pet_name_answer: "",
    });

    try {
      const res = await api.get(`/users/${id}`);
      const data = res.data;

      setSelectedUser(data);
      setTempData({
        first_name: data.first_name || "",
        middle_name: data.middle_name || "",
        last_name: data.last_name || "",
        suffix: data.suffix || "",
        email: data.email || "",
        role: data.role || "employee",
        position: data.position || "",
        unit: data.unit || "",
        section_head: data.section_head || "",
        regional_director: data.regional_director || "",
      });
    } catch (err) {
      showToast("error", err.response?.data?.message || "Failed to load user.");
      setSelectedUser(null);
    } finally {
      setModalLoading(false);
    }
  };

  const closeModal = () => {
    if (saving || savingRecovery) return;
    setSelectedUser(null);
    setTempData(INITIAL_FORM);
    setIsEditing(false);
    setIsRecoveryEditing(false);
    setIsRecoveryOpen(false);
    setRecoveryData({
      favorite_color_answer: "",
      pet_name_answer: "",
    });
  };

  const resetEditState = () => {
    if (!selectedUser) return;

    setTempData({
      first_name: selectedUser.first_name || "",
      middle_name: selectedUser.middle_name || "",
      last_name: selectedUser.last_name || "",
      suffix: selectedUser.suffix || "",
      email: selectedUser.email || "",
      role: selectedUser.role || "employee",
      position: selectedUser.position || "",
      unit: selectedUser.unit || "",
      section_head: selectedUser.section_head || "",
      regional_director: selectedUser.regional_director || "",
    });

    setIsEditing(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setTempData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRecoveryChange = (e) => {
    const { name, value } = e.target;
    setRecoveryData((prev) => ({ ...prev, [name]: value }));
  };

  const startRecoveryEditing = () => {
    setRecoveryData({
      favorite_color_answer: "",
      pet_name_answer: "",
    });
    setIsRecoveryOpen(true);
    setIsRecoveryEditing(true);
  };

  const cancelRecoveryEditing = () => {
    if (savingRecovery) return;

    setRecoveryData({
      favorite_color_answer: "",
      pet_name_answer: "",
    });
    setIsRecoveryEditing(false);
  };

  const handleBlurNormalize = (e) => {
    const { name, value } = e.target;

    let normalized = value;

    if (["first_name", "middle_name", "last_name"].includes(name)) {
      normalized = normalizeNamePart(value);
    } else if (name === "suffix") {
      normalized = normalizeSuffix(value);
    } else if (
      ["position", "unit", "section_head", "regional_director"].includes(name)
    ) {
      normalized = normalizeFreeText(value);
    } else if (name === "email") {
      normalized = normalizeEmail(value);
    }

    setTempData((prev) => ({ ...prev, [name]: normalized }));
  };

  const saveChanges = async () => {
    if (!selectedUser?.id) return;

    const normalized = normalizeFormData(tempData);

    if (!normalized.first_name.trim() || !normalized.last_name.trim()) {
      showToast("error", "First Name and Last Name are required.");
      return;
    }

    setSaving(true);

    try {
      const res = await api.put(`/users/${selectedUser.id}`, {
        first_name: normalized.first_name,
        middle_name: normalized.middle_name,
        last_name: normalized.last_name,
        suffix: normalized.suffix,
        role: normalized.role,
        position: normalized.position,
        unit: normalized.unit,
        section_head: normalized.section_head,
        regional_director: normalized.regional_director,
      });

      const updatedUser = res.data.user;

      setSelectedUser(updatedUser);
      setTempData({
        first_name: updatedUser.first_name || "",
        middle_name: updatedUser.middle_name || "",
        last_name: updatedUser.last_name || "",
        suffix: updatedUser.suffix || "",
        email: updatedUser.email || "",
        role: updatedUser.role || "employee",
        position: updatedUser.position || "",
        unit: updatedUser.unit || "",
        section_head: updatedUser.section_head || "",
        regional_director: updatedUser.regional_director || "",
      });

      setUsers((prev) =>
        prev.map((u) => (u.id === updatedUser.id ? { ...u, ...updatedUser } : u))
      );

      setIsEditing(false);
      showToast("success", "User updated successfully.");
    } catch (err) {
      const backendMsg =
        err.response?.data?.message ||
        (err.response?.data?.errors
          ? Object.values(err.response.data.errors).flat().join(" ")
          : null);

      showToast("error", backendMsg || "Failed to update user.");
    } finally {
      setSaving(false);
    }
  };

  const saveRecoveryInfo = async () => {
    if (!selectedUser?.id) return;

    if (
      !recoveryData.favorite_color_answer.trim() ||
      !recoveryData.pet_name_answer.trim()
    ) {
      showToast("error", "Please fill in both recovery answers.");
      return;
    }

    setSavingRecovery(true);

    try {
      const res = await api.put(`/users/${selectedUser.id}/recovery-info`, {
        favorite_color_answer: recoveryData.favorite_color_answer,
        pet_name_answer: recoveryData.pet_name_answer,
      });

      const updatedUser = res.data.user;

      setSelectedUser(updatedUser);
      setUsers((prev) =>
        prev.map((u) => (u.id === updatedUser.id ? { ...u, ...updatedUser } : u))
      );

      setIsRecoveryEditing(false);
      setRecoveryData({
        favorite_color_answer: "",
        pet_name_answer: "",
      });

      showToast("success", "Recovery information updated successfully.");
    } catch (err) {
      const backendMsg =
        err.response?.data?.message ||
        (err.response?.data?.errors
          ? Object.values(err.response.data.errors).flat().join(" ")
          : null);

      showToast("error", backendMsg || "Failed to update recovery information.");
    } finally {
      setSavingRecovery(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget?.id) return;

    setDeleting(true);

    try {
      await api.delete(`/users/${deleteTarget.id}`);

      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));

      if (selectedUser?.id === deleteTarget.id) {
        setSelectedUser(null);
        setTempData(INITIAL_FORM);
        setIsEditing(false);
        setIsRecoveryEditing(false);
        setIsRecoveryOpen(false);
        setRecoveryData({
          favorite_color_answer: "",
          pet_name_answer: "",
        });
      }

      showToast("success", "User deleted successfully.");
      setDeleteTarget(null);
    } catch (err) {
      showToast("error", err.response?.data?.message || "Failed to delete user.");
    } finally {
      setDeleting(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();

    return users.filter((u, index) => {
      const fullName = buildFullName(u).toLowerCase();
      const email = (u.email || "").toLowerCase();
      const role = (u.role || "").toLowerCase();
      const position = (u.position || "").toLowerCase();

      const matchesSearch =
        !q ||
        fullName.includes(q) ||
        email.includes(q) ||
        role.includes(q) ||
        position.includes(q) ||
        String(index + 1).includes(q);

      const matchesRole = roleFilter === "all" || u.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const selectedUserIndex = users.findIndex((u) => u.id === selectedUser?.id);
  const selectedAvatarClass =
    selectedUserIndex >= 0
      ? avatarClasses[selectedUserIndex % avatarClasses.length]
      : avatarClasses[0];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="h-10 w-10 animate-spin rounded-full border-b-4 border-[#F28920]" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <Toast
        type={toast.type}
        message={toast.message}
        onClose={closeToast}
        duration={2500}
      />

      <main className="mx-auto max-w-7xl px-4 pb-8 pt-20 sm:px-6 sm:pb-10 sm:pt-24 lg:px-8">
        <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="text-sm font-medium text-slate-600">
            Filter by: <span className="capitalize text-slate-900">{roleFilter}</span>
          </div>

          <div className="flex w-full items-center gap-2 md:w-auto md:self-end">
            <div className="relative flex-1 md:flex-none">
              <IconSearch
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="h-11 w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-800 shadow-sm outline-none transition focus:border-[#F28920] focus:ring-2 focus:ring-[#F28920]/15 md:w-72"
              />
            </div>

            <div className="relative shrink-0" ref={filterRef}>
              <button
                type="button"
                onClick={() => setShowRoleFilter((prev) => !prev)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50"
              >
                <IconAdjustmentsHorizontal size={18} />
              </button>

              {showRoleFilter && (
                <div className="absolute right-0 z-20 mt-2 w-40 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                  {[
                    { value: "all", label: "All" },
                    { value: "admin", label: "Admin" },
                    { value: "employee", label: "Employee" },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setRoleFilter(item.value);
                        setShowRoleFilter(false);
                      }}
                      className={`flex w-full items-center justify-between px-4 py-3 text-sm transition ${
                        roleFilter === item.value
                          ? "bg-slate-50 text-slate-900"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {item.label}
                      {roleFilter === item.value && <IconCheck size={16} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          {pageLoading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-10 w-10 animate-spin rounded-full border-b-4 border-[#F28920]" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex h-52 items-center justify-center text-sm text-slate-500">
              No users found.
            </div>
          ) : (
            <>
              <div className="block md:hidden divide-y divide-slate-100">
                {filteredUsers.map((u, index) => (
                  <div
                    key={u.id}
                    onClick={() => openUserModal(u.id)}
                    className="group cursor-pointer px-4 py-4 transition-colors hover:bg-slate-50"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                          avatarClasses[index % avatarClasses.length]
                        }`}
                      >
                        {getInitials(u)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {buildFullName(u)}
                            </p>
                            <p className="mt-1 break-all text-xs text-slate-500">
                              {u.email}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(u);
                            }}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <IconTrash size={17} />
                          </button>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${
                              roleBadgeClasses[u.role] || roleBadgeClasses.employee
                            }`}
                          >
                            {u.role}
                          </span>

                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
                            <IconBriefcase size={13} />
                            {u.position || "No position"}
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-500">
                          <div className="rounded-xl bg-slate-50 px-3 py-2">
                            <div className="flex items-center gap-1 text-slate-400">
                              <IconShield size={13} />
                              <span>Role</span>
                            </div>
                            <p className="mt-1 font-medium text-slate-700 capitalize">
                              {u.role}
                            </p>
                          </div>

                          <div className="rounded-xl bg-slate-50 px-3 py-2">
                            <div className="flex items-center gap-1 text-slate-400">
                              <IconCalendarEvent size={13} />
                              <span>Created</span>
                            </div>
                            <p className="mt-1 font-medium text-slate-700">
                              {formatDate(u.created_at)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-full border-separate border-spacing-0 text-sm">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="px-6 py-5 text-left text-sm font-semibold text-slate-700">
                        Name
                      </th>
                      <th className="px-6 py-5 text-left text-sm font-semibold text-slate-700">
                        Email address
                      </th>
                      <th className="px-6 py-5 text-left text-sm font-semibold text-slate-700">
                        Role
                      </th>
                      <th className="px-6 py-5 text-left text-sm font-semibold text-slate-700">
                        Position
                      </th>
                      <th className="px-6 py-5 text-left text-sm font-semibold text-slate-700">
                        Created
                      </th>
                      <th className="px-6 py-5 text-right text-sm font-semibold text-slate-700" />
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.map((u, index) => (
                      <tr
                        key={u.id}
                        onClick={() => openUserModal(u.id)}
                        className="group cursor-pointer transition-colors hover:bg-slate-50"
                      >
                        <td
                          className={`px-6 py-5 align-middle text-slate-900 border-t border-slate-100 ${
                            index === 0 ? "border-t-0" : ""
                          }`}
                        >
                          <div className="flex w-full items-center gap-3 text-left">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-transform duration-200 group-hover:scale-105 ${
                                avatarClasses[index % avatarClasses.length]
                              }`}
                            >
                              {getInitials(u)}
                            </div>
                            <span className="font-semibold text-slate-900 transition">
                              {buildFullName(u)}
                            </span>
                          </div>
                        </td>

                        <td
                          className={`px-6 py-5 align-middle text-slate-600 border-t border-slate-100 ${
                            index === 0 ? "border-t-0" : ""
                          }`}
                        >
                          {u.email}
                        </td>

                        <td
                          className={`px-6 py-5 align-middle border-t border-slate-100 ${
                            index === 0 ? "border-t-0" : ""
                          }`}
                        >
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              roleBadgeClasses[u.role] || roleBadgeClasses.employee
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>

                        <td
                          className={`px-6 py-5 align-middle text-slate-700 border-t border-slate-100 ${
                            index === 0 ? "border-t-0" : ""
                          }`}
                        >
                          {u.position || "—"}
                        </td>

                        <td
                          className={`px-6 py-5 align-middle text-slate-500 border-t border-slate-100 ${
                            index === 0 ? "border-t-0" : ""
                          }`}
                        >
                          {formatDate(u.created_at)}
                        </td>

                        <td
                          className={`px-6 py-5 align-middle text-right border-t border-slate-100 ${
                            index === 0 ? "border-t-0" : ""
                          }`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(u);
                            }}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <IconTrash size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </main>

      {selectedUser && (
        <div className="fixed inset-0 z-80 flex items-center justify-center p-4 sm:p-6">
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[3px]"
            onClick={closeModal}
          />

          <div className="relative z-10 w-full max-w-5xl overflow-hidden rounded-4xl border border-white/60 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.28)]">
            {modalLoading ? (
              <div className="flex h-105 items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-b-4 border-[#F28920]" />
              </div>
            ) : (
              <>
                <div className="relative overflow-hidden border-b border-slate-200 bg-[linear-gradient(135deg,#fff7ed_0%,#ffffff_48%,#f8fafc_100%)] px-5 py-5 sm:px-6 md:px-8">
                  <div className="relative flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
                    <div className="flex min-w-0 items-center gap-4">
                      <div
                        className={`flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl text-base sm:text-lg font-bold shadow-sm ${selectedAvatarClass}`}
                      >
                        {getInitials(selectedUser)}
                      </div>

                      <div className="min-w-0">
                        <h2 className="truncate text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                          {buildFullName(selectedUser)}
                        </h2>

                        <p className="mt-1 truncate text-sm text-slate-500">
                          {selectedUser.email || "No email available"}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              roleBadgeClasses[selectedUser.role] || roleBadgeClasses.employee
                            }`}
                          >
                            {selectedUser.role}
                          </span>

                          <span className="inline-flex rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500">
                            Created {formatDate(selectedUser.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-3">
                      {!isEditing ? (
                        <button
                          type="button"
                          onClick={() => setIsEditing(true)}
                          disabled={savingRecovery}
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#F28920] px-5 text-sm font-medium text-white shadow-sm transition hover:bg-[#d97b1c] disabled:opacity-60"
                        >
                          <IconEdit size={18} />
                          Edit
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={resetEditState}
                            disabled={saving || savingRecovery}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                          >
                            <IconX size={18} />
                            Cancel
                          </button>

                          <button
                            type="button"
                            onClick={saveChanges}
                            disabled={saving || savingRecovery}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#F28920] px-5 text-sm font-medium text-white shadow-sm transition hover:bg-[#d97b1c] disabled:opacity-60"
                          >
                            <IconCheck size={18} />
                            {saving ? "Saving..." : "Save"}
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={closeModal}
                        disabled={saving || savingRecovery}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 disabled:opacity-50"
                      >
                        <IconX size={20} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="max-h-[70vh] overflow-y-auto px-5 py-5 sm:px-6 sm:py-6 md:px-8">
                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                    <div className="space-y-6">
                      <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                          {[
                            ["first_name", "First Name"],
                            ["middle_name", "Middle Name"],
                            ["last_name", "Last Name"],
                            ["suffix", "Suffix"],
                          ].map(([name, label], index) => (
                            <div key={name}>
                              <label className="mb-2 block text-sm font-medium text-slate-700">
                                {label}
                              </label>

                              {isEditing ? (
                                <input
                                  ref={index === 0 ? firstInputRef : null}
                                  type="text"
                                  name={name}
                                  value={tempData[name]}
                                  onChange={handleChange}
                                  onBlur={handleBlurNormalize}
                                  disabled={saving || savingRecovery}
                                  className="h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-[#F28920] focus:ring-4 focus:ring-[#F28920]/10 disabled:opacity-60"
                                />
                              ) : (
                                <ReadField value={tempData[name]} />
                              )}
                            </div>
                          ))}
                        </div>
                      </section>

                      <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                          {[
                            ["position", "Position"],
                            ["unit", "Unit"],
                            ["section_head", "Section Head"],
                            ["regional_director", "Regional Director"],
                          ].map(([name, label]) => (
                            <div key={name}>
                              <label className="mb-2 block text-sm font-medium text-slate-700">
                                {label}
                              </label>

                              {isEditing ? (
                                <input
                                  type="text"
                                  name={name}
                                  value={tempData[name]}
                                  onChange={handleChange}
                                  onBlur={handleBlurNormalize}
                                  disabled={saving || savingRecovery}
                                  className="h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-[#F28920] focus:ring-4 focus:ring-[#F28920]/10 disabled:opacity-60"
                                />
                              ) : (
                                <ReadField value={tempData[name]} />
                              )}
                            </div>
                          ))}
                        </div>
                      </section>
                    </div>

                    <div className="space-y-6">
                      <section className="rounded-[28px] border border-slate-200 bg-slate-50/70 p-5 shadow-sm">
                        <div className="space-y-5">
                          <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                              Email
                            </label>
                            <ReadField value={tempData.email} />
                          </div>

                          <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                              Role
                            </label>

                            {isEditing ? (
                              <select
                                name="role"
                                value={tempData.role}
                                onChange={handleChange}
                                disabled={saving || savingRecovery}
                                className="h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-[#F28920] focus:ring-4 focus:ring-[#F28920]/10 disabled:opacity-60"
                              >
                                <option value="employee">employee</option>
                                <option value="admin">admin</option>
                              </select>
                            ) : (
                              <ReadField value={tempData.role} capitalize />
                            )}
                          </div>

                          <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                              Created
                            </label>
                            <ReadField value={formatDate(selectedUser.created_at)} />
                          </div>
                        </div>
                      </section>

                      <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
                        <button
                          type="button"
                          onClick={() => {
                            if (!savingRecovery) {
                              setIsRecoveryOpen((prev) => !prev);
                            }
                          }}
                          className="w-full flex items-center justify-between gap-4 px-5 py-5 text-left hover:bg-slate-50 transition-colors"
                          disabled={savingRecovery}
                        >
                          <div>
                            <h3 className="text-base font-semibold text-slate-900">
                              Recovery Information
                            </h3>
                            <p className="mt-1 text-sm text-slate-500">
                              Click to view account recovery setup status
                            </p>
                          </div>

                          <span className="text-slate-500 shrink-0">
                            {isRecoveryOpen ? (
                              <IconChevronUp size={22} />
                            ) : (
                              <IconChevronDown size={22} />
                            )}
                          </span>
                        </button>

                        {isRecoveryOpen && (
                          <div className="border-t border-slate-100 px-5 pb-5 pt-5">
                            {!isRecoveryEditing ? (
                              <>
                                <div className="space-y-5">
                                  <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                      Favorite color
                                    </label>
                                    <RecoveryStatusField
                                      value={
                                        selectedUser?.has_recovery_favorite_color
                                          ? "Set"
                                          : "Needs setup"
                                      }
                                    />
                                  </div>

                                  <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                      Pet name
                                    </label>
                                    <RecoveryStatusField
                                      value={
                                        selectedUser?.has_recovery_pet_name
                                          ? "Set"
                                          : "Needs setup"
                                      }
                                    />
                                  </div>
                                </div>

                                <div className="mt-4">
                                  <p className="text-sm text-slate-500">
                                    Recovery answers are stored securely and cannot be viewed directly.
                                  </p>
                                </div>

                                <div className="mt-5 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={startRecoveryEditing}
                                    disabled={saving || savingRecovery || isEditing}
                                    className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#F28920] px-5 text-sm font-medium text-white shadow-sm transition hover:bg-[#d97b1c] disabled:opacity-60"
                                  >
                                    <IconEdit size={18} />
                                    {selectedUser?.has_recovery_favorite_color &&
                                    selectedUser?.has_recovery_pet_name
                                      ? "Update Recovery Info"
                                      : "Set Recovery Info"}
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div className="space-y-5">
                                <div>
                                  <label className="mb-2 block text-sm font-medium text-slate-700">
                                    Favorite color
                                  </label>
                                  <input
                                    type="text"
                                    name="favorite_color_answer"
                                    value={recoveryData.favorite_color_answer}
                                    onChange={handleRecoveryChange}
                                    disabled={savingRecovery}
                                    placeholder="Enter favorite color"
                                    className="h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-[#F28920] focus:ring-4 focus:ring-[#F28920]/10 disabled:opacity-60"
                                  />
                                </div>

                                <div>
                                  <label className="mb-2 block text-sm font-medium text-slate-700">
                                    Pet name
                                  </label>
                                  <input
                                    type="text"
                                    name="pet_name_answer"
                                    value={recoveryData.pet_name_answer}
                                    onChange={handleRecoveryChange}
                                    disabled={savingRecovery}
                                    placeholder="Enter pet name"
                                    className="h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-[#F28920] focus:ring-4 focus:ring-[#F28920]/10 disabled:opacity-60"
                                  />
                                </div>

                                <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                                  <button
                                    type="button"
                                    onClick={cancelRecoveryEditing}
                                    disabled={savingRecovery}
                                    className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                                  >
                                    <IconX size={18} />
                                    Cancel
                                  </button>

                                  <button
                                    type="button"
                                    onClick={saveRecoveryInfo}
                                    disabled={savingRecovery}
                                    className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#F28920] px-5 text-sm font-medium text-white shadow-sm transition hover:bg-[#d97b1c] disabled:opacity-60"
                                  >
                                    <IconCheck size={18} />
                                    {savingRecovery ? "Saving..." : "Save Recovery Info"}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </section>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-90 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-black/40"
            onClick={() => !deleting && setDeleteTarget(null)}
          />

          <div className="relative z-10 w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-slate-900">Delete user?</h3>
            <p className="mt-2 text-sm text-slate-500">{buildFullName(deleteTarget)}</p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200 disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteUser}
                disabled={deleting}
                className="rounded-2xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}