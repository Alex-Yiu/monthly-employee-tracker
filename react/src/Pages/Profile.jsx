// src/Pages/Profile.jsx
import React, { useState, useRef, useEffect, useContext } from "react";
import Navbar from "../Components/Navbar";
import {
  IconEdit,
  IconCamera,
  IconX,
  IconCheck,
  IconChevronDown,
  IconChevronUp,
} from "@tabler/icons-react";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import Toast from "../Components/Toast";
import ProfilePickerModal from "../Modals/ProfilePickerModal";

const BACKEND_ORIGIN = "http://127.0.0.1:8000";
const defaultAvatar = "/just_profile.jpg";
const coverImage = "/main_cover.jpg";

const buildFullName = ({ first_name, middle_name, last_name, suffix }) => {
  const fn = (first_name || "").trim();
  const mn = (middle_name || "").trim();
  const ln = (last_name || "").trim();
  const sx = (suffix || "").trim();

  const middleInitial = mn ? `${mn[0].toUpperCase()}.` : "";
  const base = [fn, middleInitial, ln].filter(Boolean).join(" ");
  return [base, sx].filter(Boolean).join(" ").trim();
};

const normalizeImageUrl = (raw) => {
  if (!raw || typeof raw !== "string") return "";

  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    try {
      const u = new URL(raw);

      if (
        (u.hostname === "localhost" || u.hostname === "127.0.0.1") &&
        (u.port === "" || u.port === "80") &&
        (u.pathname.startsWith("/storage/") || u.pathname.startsWith("/profiles/"))
      ) {
        return `${BACKEND_ORIGIN}${u.pathname}`;
      }

      return raw;
    } catch {
      // fall through
    }
  }

  const cleaned = raw.startsWith("/") ? raw : `/${raw}`;

  if (cleaned.startsWith("/profiles/") || cleaned.startsWith("/storage/")) {
    return `${BACKEND_ORIGIN}${cleaned}`;
  }

  return cleaned;
};

function Profile() {
  const { user, updateUser } = useContext(AuthContext);

  const [activeTab, setActiveTab] = useState("personal");
  const [avatarImage, setAvatarImage] = useState(defaultAvatar);

  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState("");

  const [isEditing, setIsEditing] = useState(false);
  const [isRecoveryOpen, setIsRecoveryOpen] = useState(false);
  const [isRecoveryEditing, setIsRecoveryEditing] = useState(false);
  const [isPersonalOpenMobile, setIsPersonalOpenMobile] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [savingRecovery, setSavingRecovery] = useState(false);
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
    has_recovery_favorite_color: false,
    has_recovery_pet_name: false,
  });

  const [tempData, setTempData] = useState(formData);

  const [recoveryData, setRecoveryData] = useState({
    favorite_color_answer: "",
    pet_name_answer: "",
  });

  const personalSectionRef = useRef(null);
  const firstNameInputRef = useRef(null);

  useEffect(() => {
    if (!user) return;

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
      has_recovery_favorite_color: !!user.has_recovery_favorite_color,
      has_recovery_pet_name: !!user.has_recovery_pet_name,
    };

    setFormData(next);
    setTempData(next);
  }, [user]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsPersonalOpenMobile(true);
      } else {
        setIsPersonalOpenMobile(false);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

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

      setAvatarImage(fixedUrl);
      setSelectedPreset(rawUrl);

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

  const pickPresetAvatar = async (src) => {
    if (!src) return;

    setSelectedPreset(src);
    setAvatarImage(normalizeImageUrl(src));
    setUploading(true);
    setError(null);

    try {
      const res = await api.post("/profile/avatar", { avatar: src });

      const rawUrl = res.data.profile_photo_url;

      setAvatarImage(normalizeImageUrl(rawUrl));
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

  const startEditing = () => {
    setTempData({ ...formData });
    setIsEditing(true);
    setIsPersonalOpenMobile(true);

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
        has_recovery_favorite_color: !!savedUser.has_recovery_favorite_color,
        has_recovery_pet_name: !!savedUser.has_recovery_pet_name,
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

  const handleRecoveryChange = (e) => {
    const { name, value } = e.target;
    setRecoveryData((prev) => ({ ...prev, [name]: value }));
  };

  const startRecoveryEditing = () => {
    setRecoveryData({
      favorite_color_answer: "",
      pet_name_answer: "",
    });
    setIsRecoveryEditing(true);
    setIsRecoveryOpen(true);
  };

  const cancelRecoveryEditing = () => {
    setRecoveryData({
      favorite_color_answer: "",
      pet_name_answer: "",
    });
    setIsRecoveryEditing(false);
  };

  const saveRecoveryInfo = async () => {
    if (
      !recoveryData.favorite_color_answer.trim() ||
      !recoveryData.pet_name_answer.trim()
    ) {
      showToast("error", "Please fill in both recovery answers.");
      return;
    }

    setSavingRecovery(true);

    try {
      const res = await api.put("/profile/recovery-info", {
        favorite_color_answer: recoveryData.favorite_color_answer,
        pet_name_answer: recoveryData.pet_name_answer,
      });

      const savedUser = res.data.user;

      const next = {
        ...formData,
        has_recovery_favorite_color: !!savedUser.has_recovery_favorite_color,
        has_recovery_pet_name: !!savedUser.has_recovery_pet_name,
      };

      setFormData(next);
      setIsRecoveryEditing(false);
      setRecoveryData({
        favorite_color_answer: "",
        pet_name_answer: "",
      });

      updateUser({
        has_recovery_favorite_color: !!savedUser.has_recovery_favorite_color,
        has_recovery_pet_name: !!savedUser.has_recovery_pet_name,
      });

      showToast("success", "Recovery information updated successfully!");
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

  const displayName = buildFullName(formData) || user?.name || "Unknown User";

  const DisplayBox = ({ value }) => (
    <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 min-h-12.5 flex items-center">
      {value || "—"}
    </div>
  );

  const RecoveryStatusDisplay = ({ value }) => (
    <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 min-h-12.5 flex items-center">
      {value}
    </div>
  );

  const SectionHeader = ({
    title,
    subtitle,
    isOpen,
    onToggle,
    rightContent,
    mobileOnlyCollapse = false,
  }) => (
    <div className="flex items-start justify-between gap-4">
      <button
        type="button"
        onClick={onToggle}
        className={`flex-1 text-left rounded-xl transition ${mobileOnlyCollapse ? "md:cursor-default" : ""}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
            {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
          </div>

          <span className={`${mobileOnlyCollapse ? "md:hidden" : ""} text-gray-500 shrink-0`}>
            {isOpen ? <IconChevronUp size={24} /> : <IconChevronDown size={24} />}
          </span>
        </div>
      </button>

      {rightContent}
    </div>
  );

  const isDesktop = typeof window !== "undefined" ? window.innerWidth >= 768 : false;
  const showPersonalContent = isDesktop || isPersonalOpenMobile;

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
        <div className="relative w-full">
          <img
            src={normalizeImageUrl(coverImage)}
            alt="Cover"
            className="w-full h-64 md:h-80 object-cover"
            onError={(e) => {
              e.currentTarget.src = coverImage;
            }}
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/25 to-transparent" />
        </div>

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

            <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
              <h2 className="text-3xl md:text-4xl font-bold text-[#313131]">
                {displayName}
              </h2>
              <p className="mt-1.5 text-lg md:text-xl text-[#8F8F8F] break-all sm:break-normal">
                {formData.email}
              </p>

              {error && (
                <p className="mt-2 text-red-600 text-sm font-medium">{error}</p>
              )}
            </div>
          </div>
        </div>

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

        <div className="max-w-6xl mx-auto px-6 md:px-10 py-8 md:py-12">
          {activeTab === "personal" ? (
            <div className="space-y-5 md:space-y-6">
              <div
                ref={personalSectionRef}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden scroll-mt-24"
              >
                <div className="px-6 md:px-10 py-5 md:py-6">
                  <SectionHeader
                    title="Personal Information"
                    subtitle="Tap to view your full profile details"
                    isOpen={showPersonalContent}
                    onToggle={() => {
                      if (window.innerWidth < 768) {
                        setIsPersonalOpenMobile((prev) => !prev);
                      }
                    }}
                    mobileOnlyCollapse
                    rightContent={
                      !isEditing && (
                        <button
                          onClick={startEditing}
                          className="
                            inline-flex items-center justify-center gap-2
                            h-10 w-10 md:h-auto md:w-auto
                            md:px-5 md:py-2.5
                            shrink-0 rounded-xl
                            bg-[#F28920] text-white
                            hover:bg-[#d97b1c] active:scale-95
                            transition shadow-sm
                          "
                          title="Edit profile"
                          aria-label="Edit profile"
                        >
                          <IconEdit size={18} />
                          <span className="hidden md:inline">Edit Profile</span>
                        </button>
                      )
                    }
                  />

                  {showPersonalContent && (
                    <div className="mt-6">
                      {isEditing && (
                        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto sm:justify-end mb-6">
                          <button
                            onClick={cancelEditing}
                            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition font-medium disabled:opacity-60"
                            disabled={uploading}
                          >
                            <IconX size={18} />
                            Cancel
                          </button>

                          <button
                            onClick={saveEditing}
                            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-3 bg-[#F28920] text-white rounded-xl hover:bg-[#d97b1c] transition font-medium shadow-sm disabled:opacity-60"
                            disabled={uploading}
                          >
                            <IconCheck size={18} />
                            {uploading ? "Saving..." : "Save Changes"}
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                        {[
                          ["first_name", "First Name *"],
                          ["middle_name", "Middle Name"],
                          ["last_name", "Last Name *"],
                          ["suffix", "Suffix"],
                          ["position", "Position/Designation"],
                          ["unit", "Unit"],
                          ["section_head", "Section Head"],
                          ["regional_director", "Regional Director"],
                        ].map(([name, label]) => (
                          <div key={name}>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              {label}
                            </label>
                            {isEditing ? (
                              <input
                                ref={name === "first_name" ? firstNameInputRef : null}
                                type="text"
                                name={name}
                                value={tempData[name]}
                                onChange={handleChange}
                                className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:border-[#F28920] focus:ring-1 focus:ring-[#F28920] bg-white"
                                disabled={uploading}
                              />
                            ) : (
                              <DisplayBox value={formData[name]} />
                            )}
                          </div>
                        ))}

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Email
                          </label>
                          <DisplayBox value={formData.email} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => setIsRecoveryOpen((prev) => !prev)}
                  className="
                    w-full flex items-center justify-between gap-4
                    px-6 md:px-10 py-5 md:py-6 text-left
                    hover:bg-gray-50 transition-colors
                  "
                >
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      Recovery Information
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Tap to view account recovery setup status
                    </p>
                  </div>

                  <span className="text-gray-500 shrink-0">
                    {isRecoveryOpen ? (
                      <IconChevronUp size={24} />
                    ) : (
                      <IconChevronDown size={24} />
                    )}
                  </span>
                </button>

                {isRecoveryOpen && (
                  <div className="px-6 md:px-10 pb-6 md:pb-10 border-t border-gray-100 pt-6">
                    {!isRecoveryEditing ? (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Favorite color
                            </label>
                            <RecoveryStatusDisplay
                              value={
                                formData.has_recovery_favorite_color
                                  ? "Set"
                                  : "Needs setup"
                              }
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Pet name
                            </label>
                            <RecoveryStatusDisplay
                              value={
                                formData.has_recovery_pet_name
                                  ? "Set"
                                  : "Needs setup"
                              }
                            />
                          </div>
                        </div>

                        <div className="mt-5">
                          <p className="text-sm text-gray-500">
                            Recovery answers are stored securely and cannot be viewed directly.
                          </p>
                        </div>

                        <div className="mt-6 flex justify-end">
                          <button
                            onClick={startRecoveryEditing}
                            className="
                              inline-flex items-center justify-center gap-2
                              px-5 py-3
                              bg-[#F28920] text-white rounded-xl
                              hover:bg-[#d97b1c] transition font-medium shadow-sm
                            "
                          >
                            <IconEdit size={18} />
                            {formData.has_recovery_favorite_color &&
                            formData.has_recovery_pet_name
                              ? "Update Recovery Info"
                              : "Set Recovery Info"}
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Favorite color
                            </label>
                            <input
                              type="text"
                              name="favorite_color_answer"
                              value={recoveryData.favorite_color_answer}
                              onChange={handleRecoveryChange}
                              className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:border-[#F28920] focus:ring-1 focus:ring-[#F28920] bg-white"
                              disabled={savingRecovery}
                              placeholder="Enter favorite color"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Pet name
                            </label>
                            <input
                              type="text"
                              name="pet_name_answer"
                              value={recoveryData.pet_name_answer}
                              onChange={handleRecoveryChange}
                              className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:border-[#F28920] focus:ring-1 focus:ring-[#F28920] bg-white"
                              disabled={savingRecovery}
                              placeholder="Enter pet name"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 sm:justify-end">
                          <button
                            onClick={cancelRecoveryEditing}
                            className="
                              inline-flex items-center justify-center gap-2
                              px-5 py-3
                              bg-gray-100 text-gray-700 rounded-xl
                              hover:bg-gray-200 transition font-medium
                            "
                            disabled={savingRecovery}
                          >
                            <IconX size={18} />
                            Cancel
                          </button>

                          <button
                            onClick={saveRecoveryInfo}
                            className="
                              inline-flex items-center justify-center gap-2
                              px-5 py-3
                              bg-[#F28920] text-white rounded-xl
                              hover:bg-[#d97b1c] transition font-medium shadow-sm
                            "
                            disabled={savingRecovery}
                          >
                            <IconCheck size={18} />
                            {savingRecovery ? "Saving..." : "Save Recovery Info"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 md:p-10">
              <h2 className="text-2xl font-bold mb-6">My CTO Requests</h2>
              <p className="text-gray-600">
                List of filed CTO requests (table, cards, etc.)...
              </p>
            </div>
          )}
        </div>
      </div>

      <ProfilePickerModal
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
