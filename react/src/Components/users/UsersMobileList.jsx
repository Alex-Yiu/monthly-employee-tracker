import React from "react";
import {
  IconTrash,
  IconBriefcase,
  IconCalendarEvent,
  IconShield,
} from "@tabler/icons-react";
import { buildFullName, getInitials, formatDate } from "../../utils/userHelpers";

const roleBadgeClasses = {
  admin: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  employee: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
};

export default function UsersMobileList({
  users,
  avatarClasses,
  openUserModal,
  setDeleteTarget,
}) {
  return (
    <div className="block md:hidden divide-y divide-slate-100">
      {users.map((u, index) => (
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
  );
}