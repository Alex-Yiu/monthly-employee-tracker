// src/Components/Navbar.jsx
import React, { useState, useContext, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  IconMenu2,
  IconX,
  IconLogout,
  IconChevronRight,
} from "@tabler/icons-react";
import { AuthContext } from "../context/AuthContext";
import LogoutModal from "../Modals/LogoutModal";

const BACKEND_ORIGIN = "http://127.0.0.1:8000";

// ✅ Normalize profile_photo_url so it works for:
// - presets: "/profiles/foxp3.png"
// - uploads: "http://localhost/storage/profile-photos/....jpg" (missing :8000)
// - uploads: "/storage/profile-photos/....jpg"
const normalizeImageUrl = (raw) => {
  if (!raw || typeof raw !== "string") return "";

  // Full URL
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    try {
      const u = new URL(raw);

      // Fix common bad host/port: http://localhost/storage/... (no :8000)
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

  // Relative path
  const cleaned = raw.startsWith("/") ? raw : `/${raw}`;

  // If it's a backend-served path, prefix backend origin
  if (cleaned.startsWith("/storage/") || cleaned.startsWith("/profiles/")) {
    return `${BACKEND_ORIGIN}${cleaned}`;
  }

  // Otherwise keep as-is (frontend public assets like /admin_profile.png)
  return cleaned;
};

// ✅ Helper to show Middle Initial (e.g., Alexander O. Otaza)
const buildDisplayName = (user) => {
  if (!user) return "Guest";

  const fn = (user.first_name || "").trim();
  const mn = (user.middle_name || "").trim();
  const ln = (user.last_name || "").trim();
  const sx = (user.suffix || "").trim();

  const middleInitial = mn ? `${mn[0].toUpperCase()}.` : "";
  const base = [fn, middleInitial, ln].filter(Boolean).join(" ");
  return [base, sx].filter(Boolean).join(" ").trim() || "Guest";
};

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  // ✅ glassy effect on scroll
  const [isScrolled, setIsScrolled] = useState(false);

  const navigate = useNavigate();
  const { user, logout, loading, isAdmin } = useContext(AuthContext);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLogoutConfirm = () => {
    logout();
    setIsProfileOpen(false);
    setIsMobileMenuOpen(false);
    setIsLogoutModalOpen(false);
  };

  const openLogoutModal = () => {
    setIsLogoutModalOpen(true);
  };

  const goToProfile = () => {
    navigate("/profile");
    setIsProfileOpen(false);
    setIsMobileMenuOpen(false);
  };

  if (loading) return null;

  const roleDisplay = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
    : "User";

  // ✅ Use formatted name first; fallback to user.name if needed
  const displayName = buildDisplayName(user) || user?.name || "Guest";

  const navItems = [
    { path: "/", label: "Dashboard", adminOnly: false },
    { path: "/tracker", label: "Calendar", adminOnly: false },
    { path: "/logs", label: "Activity Logs", adminOnly: true },
  ];

  // ✅ IMPORTANT: normalize so uploaded photos (storage) show correctly in navbar
  const profileImgSrc =
    normalizeImageUrl(user?.profile_photo_url) || "/admin_profile.png";

  return (
    <>
      <header
        className={`
          fixed top-0 left-0 right-0 z-50
          transition-all duration-300 ease-out
          ${
            isScrolled
              ? "bg-white/70 backdrop-blur-xl border-b border-white/40 shadow-[0_8px_30px_rgba(0,0,0,0.08)]"
              : "bg-white border-b border-gray-200 shadow-md"
          }
        `}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <NavLink
            to="/"
            className="flex items-center gap-3 hover:opacity-90 transition-opacity"
          >
            <img
              src="/ocd_logo.svg"
              alt="OCD Logo"
              className="h-10 w-10 object-contain"
            />
            <div className="flex flex-col">
              <h1 className="text-base font-semibold text-gray-900 leading-tight">
                Employee Monthly Tracker
              </h1>
              <p className="text-xs text-gray-500">Office of Civil Defense</p>
            </div>
          </NavLink>

          <div className="hidden md:flex items-center gap-8 justify-end">
            <nav className="flex items-center gap-6">
              {navItems.map((item) => {
                if (item.adminOnly && !isAdmin) return null;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className="relative group text-sm font-medium text-gray-600 pb-0.5 transition-colors duration-300"
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`${
                            isActive
                              ? "text-[#F28920]"
                              : "group-hover:text-[#F28920]"
                          }`}
                        >
                          {item.label}
                        </span>
                        <span
                          className={`absolute left-0 bottom-0 h-0.5 bg-[#F28920] transition-all duration-400 ease-out origin-left
                            ${
                              isActive
                                ? "w-full scale-x-100"
                                : "w-full scale-x-0 group-hover:scale-x-100"
                            }`}
                        />
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            <div className="relative">
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="focus:outline-none"
              >
                <img
                  src={profileImgSrc}
                  alt="Profile"
                  className="
                    h-9 w-9 rounded-full object-cover border-2 border-gray-200 shadow-sm
                    transition-all duration-300
                    hover:scale-110 hover:shadow-lg hover:ring-2 hover:ring-[#F28920]/50
                    cursor-pointer
                  "
                  onError={(e) => {
                    e.currentTarget.src = "/admin_profile.png";
                  }}
                />
              </button>

              {isProfileOpen && (
                <div
                  className="
                    absolute right-0 mt-3 w-56 bg-white rounded-xl shadow-2xl
                    border border-gray-200 py-2 z-50
                    animate-in fade-in zoom-in-95 duration-200 origin-top-right
                  "
                >
                  <button
                    onClick={goToProfile}
                    className="
                      w-full text-left px-5 py-3 text-sm
                      text-gray-900 hover:bg-gray-50 transition-colors duration-200
                      cursor-pointer
                    "
                  >
                    <p className="font-medium">{displayName}</p>
                    <p className="text-xs text-gray-500">{roleDisplay}</p>
                  </button>

                  <button
                    onClick={openLogoutModal}
                    className="
                      w-full flex items-center gap-3 px-5 py-3 text-sm
                      text-red-600 hover:bg-red-50 transition-colors duration-200
                      cursor-pointer
                    "
                  >
                    <IconLogout size={18} stroke={2} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden text-gray-700 hover:text-[#F28920] focus:outline-none transition-colors"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? (
              <IconX size={28} stroke={2} />
            ) : (
              <IconMenu2 size={28} stroke={2} />
            )}
          </button>
        </div>

        {isMobileMenuOpen && (
          <div
            className={`
              md:hidden border-t shadow-lg animate-in slide-in-from-top duration-300
              ${
                isScrolled
                  ? "bg-white/75 backdrop-blur-xl border-white/40"
                  : "bg-white border-gray-200"
              }
            `}
          >
            <div className="px-4 py-6 space-y-6">
              <nav className="flex flex-col gap-5">
                {navItems.map((item) => {
                  if (item.adminOnly && !isAdmin) return null;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="relative group text-base font-medium text-gray-700 pb-1 transition-colors duration-300"
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={`${
                              isActive
                                ? "text-[#F28920]"
                                : "group-hover:text-[#F28920]"
                            }`}
                          >
                            {item.label}
                          </span>
                          <span
                            className={`absolute left-0 bottom-0 h-0.5 bg-[#F28920] transition-all duration-400 ease-out origin-left
                              ${
                                isActive
                                  ? "w-full scale-x-100"
                                  : "w-full scale-x-0 group-hover:scale-x-100"
                              }`}
                          />
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>

              <div className="flex flex-col gap-5 pt-5 border-t border-gray-200">
                <button
                  type="button"
                  onClick={goToProfile}
                  className="
                    w-full flex items-center justify-between gap-3 p-3 rounded-xl
                    hover:bg-gray-50 active:bg-gray-100
                    transition-colors text-left
                    focus:outline-none focus:ring-2 focus:ring-[#F28920]/40
                  "
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={profileImgSrc}
                      alt="Profile"
                      className="h-10 w-10 rounded-full object-cover border-2 border-gray-200 shadow-sm shrink-0"
                      onError={(e) => {
                        e.currentTarget.src = "/admin_profile.png";
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {displayName}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {roleDisplay}
                      </p>
                    </div>
                  </div>

                  <IconChevronRight size={18} className="text-gray-400 shrink-0" />
                </button>

                <button
                  onClick={openLogoutModal}
                  className="
                    flex items-center justify-center gap-2 px-5 py-3
                    bg-red-50 text-red-700 font-medium rounded-lg
                    hover:bg-red-100 transition-all duration-300
                    cursor-pointer
                  "
                >
                  <IconLogout size={18} stroke={2} />
                  Logout
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
      />
    </>
  );
}