// src/Pages/Profile.jsx
import React, { useState, useRef, useEffect, useContext } from "react";
import Navbar from "../Components/Navbar";
import {
  IconEdit,
  IconCamera,
  IconLock,
  IconX,
  IconCheck,
} from "@tabler/icons-react";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import Toast from "../Components/Toast";

// 🔧 IMPORTANT:
// Your React runs on :5173, but your images are served by Laravel on :8000.
// So we force all avatar/cover/profile URLs to use the backend origin.
const BACKEND_ORIGIN = "http://127.0.0.1:8000";

// If these images are inside your React public folder, keep them as-is.
// If they are inside Laravel public folder, change them to `${BACKEND_ORIGIN}/just_profile.jpg` etc.
const defaultAvatar = "/just_profile.jpg";
const coverImage = "/main_cover.jpg";

// ✅ Put your preset avatars here (these exist in Laravel: public/profiles/*)
const PRESET_AVATARS = [
  "/profiles/foxp1.png",
  "/profiles/foxp2.png",
  "/profiles/foxp3.png",
  "/profiles/foxp4.png",
  "/profiles/foxp5.png",
  "/profiles/panda1.png",
  "/profiles/panda2.png",
  "/profiles/panda3.png",
  "/profiles/panda4.png",
  "/profiles/panda5.png",
  "/profiles/pig1.png",
  "/profiles/pig2.png",
  "/profiles/pig3.png",
  "/profiles/pig4.png",
  "/profiles/pig5.png",
];

const buildFullName = ({ first_name, middle_name, last_name, suffix }) => {
  const fn = (first_name || "").trim();
  const mn = (middle_name || "").trim();
  const ln = (last_name || "").trim();
  const sx = (suffix || "").trim();

  const middleInitial = mn ? `${mn[0].toUpperCase()}.` : "";
  const base = [fn, middleInitial, ln].filter(Boolean).join(" ");
  return [base, sx].filter(Boolean).join(" ").trim();
};

/**
 * Normalize any avatar URL to a browser-loadable URL.
 *
 * Handles:
 * - "/profiles/x.png"            -> "http://127.0.0.1:8000/profiles/x.png"
 * - "/storage/x.jpg"             -> "http://127.0.0.1:8000/storage/x.jpg"
 * - "storage/x.jpg"              -> "http://127.0.0.1:8000/storage/x.jpg"
 * - "http://localhost/storage/x" -> "http://127.0.0.1:8000/storage/x"
 * - already-correct full URL stays as-is
 */
const normalizeImageUrl = (raw) => {
  if (!raw || typeof raw !== "string") return "";

  // Already a full URL
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    try {
      const u = new URL(raw);

      // If backend returns "http://localhost/storage/..." (missing :8000), fix it.
      if (
        (u.hostname === "localhost" || u.hostname === "127.0.0.1") &&
        (u.port === "" || u.port === "80") &&
        (u.pathname.startsWith("/storage/") || u.pathname.startsWith("/profiles/"))
      ) {
        return `${BACKEND_ORIGIN}${u.pathname}`;
      }

      return raw;
    } catch {
      // If URL parsing fails, fall through
    }
  }

  // Relative paths
  const cleaned = raw.startsWith("/") ? raw : `/${raw}`;

  // If it's backend-served paths, prefix backend origin
  if (cleaned.startsWith("/profiles/") || cleaned.startsWith("/storage/")) {
    return `${BACKEND_ORIGIN}${cleaned}`;
  }

  // Otherwise assume it's a React public asset like "/just_profile.jpg"
  return cleaned;
};

// Compare by pathname so selected works for absolute vs relative
const toPathname = (src) => {
  if (!src || typeof src !== "string") return "";
  if (src.startsWith("http://") || src.startsWith("https://")) {
    try {
      return new URL(src).pathname;
    } catch {
      return src;
    }
  }
  return src.startsWith("/") ? src : `/${src}`;
};

// ✅ SHAREit-like picker modal (kept inside this file)
function AvatarPickerModal({
  isOpen,
  onClose,
  onPick,
  selected,
  onUploadClick,
  loading,
}) {
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const stop = (e) => e.stopPropagation();
  const selectedPath = toPathname(selected);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-80 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
    >
      <div
        onClick={stop}
        className="
          w-full sm:max-w-2xl bg-white rounded-2xl shadow-2xl border border-white/30
          animate-in fade-in zoom-in-95 duration-200 overflow-hidden
        "
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Choose a profile
            </h3>
            <p className="text-sm text-gray-500">Select an existing avatar</p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition"
            aria-label="Close"
            disabled={loading}
          >
            <IconX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-5">
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-4">
            {PRESET_AVATARS.map((src) => {
              const isSelected = toPathname(src) === selectedPath;
              const imgSrc = normalizeImageUrl(src);

              return (
                <button
                  key={src}
                  onClick={() => onPick?.(src)} // keep sending "/profiles/xxx.png"
                  disabled={loading}
                  className={`
                    relative group rounded-2xl overflow-hidden border transition-all bg-white
                    ${
                      isSelected
                        ? "border-[#F28920] ring-2 ring-[#F28920]/40"
                        : "border-gray-200 hover:border-[#F28920]/60"
                    }
                    ${loading ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
                  `}
                  title={src.split("/").pop()}
                >
                  <img
                    src={imgSrc}
                    alt="preset avatar"
                    className="w-full aspect-square object-cover"
                    draggable={false}
                    onError={(e) => {
                      e.currentTarget.src = normalizeImageUrl("/profiles/blank.png");
                    }}
                  />

                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />

                  {isSelected && (
                    <div className="absolute top-2 right-2 bg-white/90 rounded-full p-1 shadow">
                      <IconCheck size={16} className="text-[#F28920]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 flex-wrap">
            <p className="text-xs text-gray-500">
              You can also upload a custom photo if you want.
            </p>

            <button
              type="button"
              onClick={onUploadClick}
              disabled={loading}
              className="
                px-4 py-2 rounded-lg bg-white border border-gray-200 shadow-sm
                hover:bg-gray-50 transition text-sm font-medium text-gray-700
              "
            >
              Upload photo
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-200 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-gray-100 hover:bg-gray-200 transition font-medium text-gray-700"
            disabled={loading}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function Profile() {
  const { user, updateUser, isAdmin } = useContext(AuthContext);

  const [activeTab, setActiveTab] = useState("personal");
  const [avatarImage, setAvatarImage] = useState(defaultAvatar);

  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState("");

  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const [toast, setToast] = useState({ type: "", message: "" });
  const showToast = (type, message) => setToast({ type, message });
  const closeToast = () => setToast({ type: "", message: "" });

  const [formData, setFormData] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    suffix: "",

    email: "unknown@example.com",
    position: "",
    unit: "",
    section_head: "",
    regional_director: "",
  });

  const [tempData, setTempData] = useState(formData);

  const personalSectionRef = useRef(null);
  const firstNameInputRef = useRef(null);

  useEffect(() => {
    if (!user) return;

    // ✅ Normalize so it always loads from the correct backend port
    const currentAvatarRaw = user.profile_photo_url || "";
    const currentAvatar = currentAvatarRaw
      ? normalizeImageUrl(currentAvatarRaw)
      : defaultAvatar;

    setAvatarImage(currentAvatar);
    setSelectedPreset(currentAvatarRaw || "");

    const next = {
      first_name: user.first_name || "",
      middle_name: user.middle_name || "",
      last_name: user.last_name || "",
      suffix: user.suffix || "",

      email: user.email || "unknown@example.com",
      position: user.position || "",
      unit: user.unit || "",
      section_head: user.section_head || "",
      regional_director: user.regional_director || "",
    };

    setFormData(next);
    setTempData(next);
  }, [user]);

  // PHOTO UPLOAD (allowed for everyone)
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // instant preview
    const reader = new FileReader();
    reader.onload = (ev) => setAvatarImage(ev.target.result);
    reader.readAsDataURL(file);

    setUploading(true);
    setError(null);

    const fd = new FormData();
    fd.append("photo", file);

    try {
      const res = await api.post("/profile/photo", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const rawUrl = res.data.profile_photo_url;
      const fixedUrl = normalizeImageUrl(rawUrl);

      // ✅ show correct image
      setAvatarImage(fixedUrl);

      // keep original in selection (for comparison/pathname)
      setSelectedPreset(rawUrl);

      // ✅ update auth context with RAW url (backend truth)
      updateUser({ profile_photo_url: rawUrl });

      showToast("success", "Profile photo updated successfully!");
      setIsAvatarPickerOpen(false);
    } catch (err) {
      const backendMsg =
        err.response?.data?.message ||
        (err.response?.data?.errors
          ? Object.values(err.response.data.errors).flat().join(" ")
          : null);

      const msg = backendMsg || "Failed to upload photo";
      setError(msg);
      showToast("error", msg);

      const fallback = user?.profile_photo_url
        ? normalizeImageUrl(user.profile_photo_url)
        : defaultAvatar;

      setAvatarImage(fallback);
      setSelectedPreset(user?.profile_photo_url || "");
    } finally {
      setUploading(false);
    }

    e.target.value = null;
  };

  const triggerFileInput = () => {
    if (!uploading) document.getElementById("avatar-upload")?.click();
  };

  // ✅ pick preset avatar and save to backend
  const pickPresetAvatar = async (src) => {
    if (!src) return;

    // show instantly
    setSelectedPreset(src);
    setAvatarImage(normalizeImageUrl(src));
    setUploading(true);
    setError(null);

    try {
      const res = await api.post("/profile/avatar", { avatar: src });

      const rawUrl = res.data.profile_photo_url;
      const fixedUrl = normalizeImageUrl(rawUrl);

      setAvatarImage(fixedUrl);
      setSelectedPreset(rawUrl);
      updateUser({ profile_photo_url: rawUrl });

      showToast("success", "Profile avatar updated!");
      setIsAvatarPickerOpen(false);
    } catch (err) {
      const backendMsg =
        err.response?.data?.message ||
        (err.response?.data?.errors
          ? Object.values(err.response.data.errors).flat().join(" ")
          : null);

      const msg = backendMsg || "Failed to update avatar";
      setError(msg);
      showToast("error", msg);

      const fallback = user?.profile_photo_url
        ? normalizeImageUrl(user.profile_photo_url)
        : defaultAvatar;

      setAvatarImage(fallback);
      setSelectedPreset(user?.profile_photo_url || "");
    } finally {
      setUploading(false);
    }
  };

  // EDIT PROFILE (admins only)
  const startEditing = () => {
    if (!isAdmin) return;

    setTempData({ ...formData });
    setIsEditing(true);

    setTimeout(() => {
      personalSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });

      setTimeout(() => {
        firstNameInputRef.current?.focus();
      }, 400);
    }, 100);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setTempData({ ...formData });
    setError(null);
  };

  const saveEditing = async () => {
    if (!isAdmin) return;

    setUploading(true);
    setError(null);

    if (!tempData.first_name.trim() || !tempData.last_name.trim()) {
      setUploading(false);
      const msg = "First Name and Last Name are required.";
      setError(msg);
      showToast("error", msg);
      return;
    }

    try {
      const res = await api.put("/profile", {
        first_name: tempData.first_name,
        middle_name: tempData.middle_name,
        last_name: tempData.last_name,
        suffix: tempData.suffix,
        position: tempData.position,
        unit: tempData.unit,
        section_head: tempData.section_head,
        regional_director: tempData.regional_director,
      });

      const savedUser = res.data.user;

      const next = {
        first_name: savedUser.first_name || "",
        middle_name: savedUser.middle_name || "",
        last_name: savedUser.last_name || "",
        suffix: savedUser.suffix || "",

        email: savedUser.email || "unknown@example.com",
        position: savedUser.position || "",
        unit: savedUser.unit || "",
        section_head: savedUser.section_head || "",
        regional_director: savedUser.regional_director || "",
      };

      setFormData(next);
      setTempData(next);
      setIsEditing(false);

      updateUser({
        ...next,
        name: buildFullName(next),
      });

      showToast("success", "Profile updated successfully!");
    } catch (err) {
      const backendMsg =
        err.response?.data?.message ||
        (err.response?.data?.errors
          ? Object.values(err.response.data.errors).flat().join(" ")
          : null);

      const msg = backendMsg || "Failed to update profile";
      setError(msg);
      showToast("error", msg);
    } finally {
      setUploading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setTempData((prev) => ({ ...prev, [name]: value }));
  };

  const displayName = buildFullName(formData) || user?.name || "Unknown User";

  const LockedDisplay = ({ value }) => (
    <div className="relative group">
      <div
        className="
          p-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-900
          flex items-center justify-between gap-3
        "
      >
        <span className="truncate">{value || "—"}</span>

        {!isAdmin && (
          <span className="inline-flex items-center text-gray-400">
            <IconLock size={16} />
          </span>
        )}
      </div>

      {!isAdmin && (
        <div
          className="
            pointer-events-none absolute -top-10 left-2
            opacity-0 group-hover:opacity-100 transition-opacity
            bg-gray-900 text-white text-xs px-3 py-1.5 rounded-lg shadow-lg
            whitespace-nowrap
          "
        >
          Admin only
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 scroll-smooth">
      <Navbar />

      <Toast
        type={toast.type}
        message={toast.message}
        onClose={closeToast}
        duration={2500}
      />

      <div className="relative pt-20">
        {/* Cover */}
        <div className="relative w-full">
          <img
            src={normalizeImageUrl(coverImage)}
            alt="Cover"
            className="w-full h-64 md:h-80 object-cover"
            onError={(e) => {
              // If your cover is not on backend, remove this onError
              e.currentTarget.src = coverImage;
            }}
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/25 to-transparent" />
        </div>

        {/* Header */}
        <div className="relative -mt-20 px-6 md:px-12 max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6">
            <div
              className="relative group cursor-pointer"
              onClick={() => setIsAvatarPickerOpen(true)}
              title="Change profile"
            >
              <img
                src={avatarImage}
                alt="Profile"
                className="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover border-4 border-white shadow-xl transition-all duration-300 group-hover:scale-105"
                onError={(e) => {
                  e.currentTarget.src = defaultAvatar;
                }}
              />

              <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <IconCamera size={32} className="text-white" />
              </div>

              <input
                type="file"
                id="avatar-upload"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploading}
              />
            </div>

            <div className="flex flex-col items-center sm:items-start">
              <h2 className="text-3xl md:text-4xl font-bold text-[#313131]">
                {displayName}
              </h2>
              <p className="mt-1.5 text-lg md:text-xl text-[#8F8F8F]">
                {formData.email}
              </p>

              {error && (
                <p className="mt-2 text-red-600 text-sm font-medium">{error}</p>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-6xl mx-auto px-6 md:px-10 mt-12">
          <div className="hidden md:flex border-b border-gray-300">
            <button
              className={`px-8 py-4 font-medium text-lg transition-all duration-200 ${
                activeTab === "personal"
                  ? "border-b-4 border-[#F28920] text-[#F28920]"
                  : "text-gray-700 hover:text-[#F28920] hover:bg-gray-50/50"
              }`}
              onClick={() => setActiveTab("personal")}
            >
              Personal Information
            </button>

            <button
              className={`px-8 py-4 font-medium text-lg transition-all duration-200 ${
                activeTab === "ctos"
                  ? "border-b-4 border-[#F28920] text-[#F28920]"
                  : "text-gray-700 hover:text-[#F28920] hover:bg-gray-50/50"
              }`}
              onClick={() => setActiveTab("ctos")}
            >
              My CTO Requests
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-6xl mx-auto px-6 md:px-10 py-12">
          {activeTab === "personal" ? (
            <div
              ref={personalSectionRef}
              className={`
                bg-white rounded-xl border border-gray-200 shadow-sm p-8 md:p-10 scroll-mt-24
                ${!isAdmin ? "select-none" : ""}
              `}
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900">
                  Personal Information
                </h2>

                {!isEditing ? (
                  isAdmin ? (
                    <button
                      onClick={startEditing}
                      className="flex items-center gap-2 px-5 py-2.5 bg-[#F28920] text-white rounded-lg hover:bg-[#d97b1c] transition font-medium"
                    >
                      <IconEdit size={18} />
                      Edit Profile
                    </button>
                  ) : (
                    <div />
                  )
                ) : (
                  <div className="flex gap-3">
                    <button
                      onClick={cancelEditing}
                      className="px-6 py-2.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium"
                      disabled={uploading}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={saveEditing}
                      className="px-6 py-2.5 bg-[#F28920] text-white rounded-lg hover:bg-[#d97b1c] transition font-medium"
                      disabled={uploading}
                    >
                      {uploading ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* First Name */}
                <div className={!isAdmin ? "cursor-not-allowed" : ""}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  {isAdmin && isEditing ? (
                    <input
                      ref={firstNameInputRef}
                      type="text"
                      name="first_name"
                      value={tempData.first_name}
                      onChange={handleChange}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#F28920] focus:ring-1 focus:ring-[#F28920] bg-white"
                      disabled={uploading}
                    />
                  ) : (
                    <LockedDisplay value={formData.first_name} />
                  )}
                </div>

                {/* Middle Name */}
                <div className={!isAdmin ? "cursor-not-allowed" : ""}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Middle Name
                  </label>
                  {isAdmin && isEditing ? (
                    <input
                      type="text"
                      name="middle_name"
                      value={tempData.middle_name}
                      onChange={handleChange}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#F28920] focus:ring-1 focus:ring-[#F28920]"
                      disabled={uploading}
                    />
                  ) : (
                    <LockedDisplay value={formData.middle_name} />
                  )}
                </div>

                {/* Last Name */}
                <div className={!isAdmin ? "cursor-not-allowed" : ""}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  {isAdmin && isEditing ? (
                    <input
                      type="text"
                      name="last_name"
                      value={tempData.last_name}
                      onChange={handleChange}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#F28920] focus:ring-1 focus:ring-[#F28920]"
                      disabled={uploading}
                    />
                  ) : (
                    <LockedDisplay value={formData.last_name} />
                  )}
                </div>

                {/* Suffix */}
                <div className={!isAdmin ? "cursor-not-allowed" : ""}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Suffix
                  </label>
                  {isAdmin && isEditing ? (
                    <input
                      type="text"
                      name="suffix"
                      value={tempData.suffix}
                      onChange={handleChange}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#F28920] focus:ring-1 focus:ring-[#F28920]"
                      disabled={uploading}
                    />
                  ) : (
                    <LockedDisplay value={formData.suffix} />
                  )}
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-900">
                    {formData.email}
                  </div>
                </div>

                {/* Position/Designation */}
                <div className={!isAdmin ? "cursor-not-allowed" : ""}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Position/Designation
                  </label>
                  {isAdmin && isEditing ? (
                    <input
                      type="text"
                      name="position"
                      value={tempData.position}
                      onChange={handleChange}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#F28920] focus:ring-1 focus:ring-[#F28920]"
                      disabled={uploading}
                    />
                  ) : (
                    <LockedDisplay value={formData.position} />
                  )}
                </div>

                {/* Unit */}
                <div className={!isAdmin ? "cursor-not-allowed" : ""}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Unit
                  </label>
                  {isAdmin && isEditing ? (
                    <input
                      type="text"
                      name="unit"
                      value={tempData.unit}
                      onChange={handleChange}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#F28920] focus:ring-1 focus:ring-[#F28920]"
                      disabled={uploading}
                    />
                  ) : (
                    <LockedDisplay value={formData.unit} />
                  )}
                </div>

                {/* Section Head */}
                <div className={!isAdmin ? "cursor-not-allowed" : ""}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Section Head
                  </label>
                  {isAdmin && isEditing ? (
                    <input
                      type="text"
                      name="section_head"
                      value={tempData.section_head}
                      onChange={handleChange}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#F28920] focus:ring-1 focus:ring-[#F28920]"
                      disabled={uploading}
                    />
                  ) : (
                    <LockedDisplay value={formData.section_head} />
                  )}
                </div>

                {/* Regional Director */}
                <div className={!isAdmin ? "cursor-not-allowed" : ""}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Regional Director
                  </label>
                  {isAdmin && isEditing ? (
                    <input
                      type="text"
                      name="regional_director"
                      value={tempData.regional_director}
                      onChange={handleChange}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#F28920] focus:ring-1 focus:ring-[#F28920]"
                      disabled={uploading}
                    />
                  ) : (
                    <LockedDisplay value={formData.regional_director} />
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 md:p-10">
              <h2 className="text-2xl font-bold mb-6">My CTO Requests</h2>
              <p className="text-gray-600">
                List of filed CTO requests (table, cards, etc.)...
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ✅ Avatar Picker Modal */}
      <AvatarPickerModal
        isOpen={isAvatarPickerOpen}
        onClose={() => !uploading && setIsAvatarPickerOpen(false)}
        onPick={pickPresetAvatar}
        selected={selectedPreset}
        onUploadClick={triggerFileInput}
        loading={uploading}
      />
    </div>
  );
}

export default Profile;