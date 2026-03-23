import React from "react";
import { IconTrash } from "@tabler/icons-react";
import { buildFullName, getInitials, formatDate } from "../../utils/userHelpers";

const roleBadgeClasses = {
  admin: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  employee: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
};

export default function UsersTable({
  users,
  avatarClasses,
  openUserModal,
  setDeleteTarget,
}) {
  return (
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
          {users.map((u, index) => (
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
  );
}