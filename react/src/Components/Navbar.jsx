// src/Components/Navbar.jsx
import React, { useState, useContext } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { IconMenu2, IconX, IconLogout } from "@tabler/icons-react";
import { AuthContext } from "../context/AuthContext";
import LogoutModal from "../Modals/LogoutModal"; // ← New import

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false); // ← New state for modal
  const navigate = useNavigate();
  const { user, logout, loading, isAdmin } = useContext(AuthContext);

  const handleLogoutConfirm = () => {
    logout(); // ← Calls your existing logout() with API + localStorage clear
    setIsProfileOpen(false);
    setIsMobileMenuOpen(false);
    setIsLogoutModalOpen(false);
    navigate("/login");
  };

  const openLogoutModal = () => {
    setIsLogoutModalOpen(true);
  };

  if (loading) {
    return null;
  }

  const roleDisplay = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
    : "User";

  const navItems = [
    { path: "/", label: "Dashboard", adminOnly: false },
    { path: "/tracker", label: "Tracker", adminOnly: false },
    { path: "/logs", label: "Activity Logs", adminOnly: true },
  ];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          {/* Logo + Title */}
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

          {/* Desktop Nav + Profile */}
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
                            isActive ? "text-[#F28920]" : "group-hover:text-[#F28920]"
                          }`}
                        >
                          {item.label}
                        </span>
                        <span
                          className={`absolute left-0 bottom-0 h-0.5 bg-[#F28920] transition-all duration-400 ease-out origin-left
                            ${isActive ? "w-full scale-x-100" : "w-full scale-x-0 group-hover:scale-x-100"}`}
                        />
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            {/* Profile Dropdown */}
            <div className="relative">
              <img
                src="/admin_profile.png"
                alt="Profile"
                className="
                  h-9 w-9 rounded-full object-cover border-2 border-gray-200 shadow-sm
                  cursor-pointer transition-all duration-300
                  hover:scale-110 hover:shadow-lg hover:ring-2 hover:ring-[#F28920]/50
                "
                onClick={() => setIsProfileOpen(!isProfileOpen)}
              />

              {isProfileOpen && (
                <div
                  className="
                    absolute right-0 mt-3 w-56 bg-white rounded-xl shadow-2xl
                    border border-gray-200 py-2 z-50
                    animate-in fade-in zoom-in-95 duration-200 origin-top-right
                  "
                >
                  <div className="px-5 py-3 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900">
                      {user?.name || "Guest"}
                    </p>
                    <p className="text-xs text-gray-500">
                      {roleDisplay}
                    </p>
                  </div>
                  <button
                    onClick={openLogoutModal} // ← Opens custom modal instead of confirm
                    className="
                      w-full flex items-center gap-3 px-5 py-3 text-sm
                      text-red-600 hover:bg-red-50 transition-colors duration-200
                    "
                  >
                    <IconLogout size={18} stroke={2} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Hamburger */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden text-gray-700 hover:text-[#F28920] focus:outline-none transition-colors"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <IconX size={28} stroke={2} /> : <IconMenu2 size={28} stroke={2} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-gray-200 shadow-lg animate-in slide-in-from-top duration-300">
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
                              isActive ? "text-[#F28920]" : "group-hover:text-[#F28920]"
                            }`}
                          >
                            {item.label}
                          </span>
                          <span
                            className={`absolute left-0 bottom-0 h-0.5 bg-[#F28920] transition-all duration-400 ease-out origin-left
                              ${isActive ? "w-full scale-x-100" : "w-full scale-x-0 group-hover:scale-x-100"}`}
                          />
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>

              {/* Mobile Profile + Logout */}
              <div className="flex flex-col gap-5 pt-5 border-t border-gray-200">
                <div className="flex items-center gap-3">
                  <img
                    src="/admin_profile.png"
                    alt="Profile"
                    className="h-10 w-10 rounded-full object-cover border-2 border-gray-200 shadow-sm"
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {user?.name || "Guest"}
                    </p>
                    <p className="text-xs text-gray-500">
                      {roleDisplay}
                    </p>
                  </div>
                </div>
                <button
                  onClick={openLogoutModal} // ← Opens custom modal
                  className="
                    flex items-center justify-center gap-2 px-5 py-3
                    bg-red-50 text-red-700 font-medium rounded-lg
                    hover:bg-red-100 transition-all duration-300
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

      {/* Custom Logout Modal */}
      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
      />
    </>
  );
}