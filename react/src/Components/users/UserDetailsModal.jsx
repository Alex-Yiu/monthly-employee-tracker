import React from "react";
import {
  IconX,
  IconCheck,
  IconEdit,
  IconChevronDown,
  IconChevronUp,
} from "@tabler/icons-react";
import ReadField from "./ReadField";
import RecoveryStatusField from "./RecoveryStatusField";
import { buildFullName, getInitials, formatDate } from "../../utils/userHelpers";

const roleBadgeClasses = {
  admin: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  employee: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
};

export default function UserDetailsModal({
  selectedUser,
  modalLoading,
  closeModal,
  selectedAvatarClass,
  isEditing,
  setIsEditing,
  resetEditState,
  saveChanges,
  saving,
  savingRecovery,
  tempData,
  handleChange,
  handleBlurNormalize,
  firstInputRef,
  isRecoveryOpen,
  setIsRecoveryOpen,
  isRecoveryEditing,
  startRecoveryEditing,
  cancelRecoveryEditing,
  saveRecoveryInfo,
  recoveryData,
  handleRecoveryChange,
}) {
  if (!selectedUser) return null;

  return (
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
  );
}