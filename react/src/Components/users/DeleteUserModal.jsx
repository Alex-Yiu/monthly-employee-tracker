import React from "react";
import { buildFullName } from "../../utils/userHelpers";

export default function DeleteUserModal({
  deleteTarget,
  deleting,
  setDeleteTarget,
  handleDeleteUser,
}) {
  if (!deleteTarget) return null;

  return (
    <div className="fixed inset-0 z-90 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/40"
        onClick={() => !deleting && setDeleteTarget(null)}
      />

      <div className="relative z-10 w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-6 shadow-2xl">
        <h3 className="text-lg font-semibold text-slate-900">Delete user?</h3>

        <p className="mt-2 text-sm text-slate-500">
          {buildFullName(deleteTarget)}
        </p>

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
  );
}