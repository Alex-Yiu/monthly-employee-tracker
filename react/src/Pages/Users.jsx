import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import UserDetailsModal from "../Components/users/UserDetailsModal";
import DeleteUserModal from "../Components/users/DeleteUserModal";
import UsersMobileList from "../Components/users/UsersMobileList";
import UsersTable from "../Components/users/UsersTable";
import {
  IconSearch,
  IconAdjustmentsHorizontal,
  IconCheck,
} from "@tabler/icons-react";
import Navbar from "../Components/Navbar";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import Toast from "../Components/Toast";
import {
  normalizeNamePart,
  normalizeFreeText,
  normalizeSuffix,
  normalizeEmail,
  normalizeFormData,
  buildFullName,
} from "../utils/userHelpers";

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
              <UsersMobileList
                users={filteredUsers}
                avatarClasses={avatarClasses}
                openUserModal={openUserModal}
                setDeleteTarget={setDeleteTarget}
              />

              <UsersTable
                users={filteredUsers}
                avatarClasses={avatarClasses}
                openUserModal={openUserModal}
                setDeleteTarget={setDeleteTarget}
              />
            </>
          )}
        </div>
      </main>

      <UserDetailsModal
        selectedUser={selectedUser}
        modalLoading={modalLoading}
        closeModal={closeModal}
        selectedAvatarClass={selectedAvatarClass}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        resetEditState={resetEditState}
        saveChanges={saveChanges}
        saving={saving}
        savingRecovery={savingRecovery}
        tempData={tempData}
        handleChange={handleChange}
        handleBlurNormalize={handleBlurNormalize}
        firstInputRef={firstInputRef}
        isRecoveryOpen={isRecoveryOpen}
        setIsRecoveryOpen={setIsRecoveryOpen}
        isRecoveryEditing={isRecoveryEditing}
        startRecoveryEditing={startRecoveryEditing}
        cancelRecoveryEditing={cancelRecoveryEditing}
        saveRecoveryInfo={saveRecoveryInfo}
        recoveryData={recoveryData}
        handleRecoveryChange={handleRecoveryChange}
      />

      <DeleteUserModal
        deleteTarget={deleteTarget}
        deleting={deleting}
        setDeleteTarget={setDeleteTarget}
        handleDeleteUser={handleDeleteUser}
      />
    </div>
  );
}
