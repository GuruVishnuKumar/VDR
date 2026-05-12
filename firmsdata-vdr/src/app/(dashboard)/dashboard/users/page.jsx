import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { format } from "date-fns";
import { clsx } from "clsx";
import { InviteUserButton } from "@/components/users/InviteUserButton";
import { RemoveUserButton } from "@/components/users/RemoveUserButton";

export const metadata = { title: "Users" };

const ROLE_COLORS = {
  company_owner: "bg-purple-100 text-purple-700",
  super_admin:   "bg-brand-100 text-brand-700",
  admin:         "bg-blue-100 text-blue-700",
  sub_admin:     "bg-cyan-100 text-cyan-700",
  external_user: "bg-gray-100 text-gray-600",
};

export default async function UsersPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!["company_owner", "super_admin", "admin"].includes(session.role)) redirect("/dashboard");

  const db = getDb();
  const users = db.prepare(
    "SELECT * FROM users WHERE company_id = ? ORDER BY created_at DESC"
  ).all(session.company_id);

  const rooms = db.prepare(
    "SELECT id, name FROM data_rooms WHERE company_id = ? AND is_active = 1"
  ).all(session.company_id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Users</h1>
          <p className="text-sm text-gray-500 mt-1">{users.length} members</p>
        </div>
        <InviteUserButton rooms={rooms} />
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-100 bg-gray-50">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">User</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Role</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Status</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Last Login</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Joined</th>
              <th className="px-5 py-3 text-right text-xs font-medium text-gray-400 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700 text-xs font-bold uppercase">
                      {u.full_name.slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{u.full_name}</p>
                      <p className="text-xs text-gray-400">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className={clsx("badge capitalize", ROLE_COLORS[u.role] || "bg-gray-100 text-gray-600")}>
                    {u.role.replace(/_/g, " ")}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span className={clsx("badge", u.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}>
                    {u.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-5 py-3 text-xs text-gray-400">
                  {u.last_login_at ? format(new Date(u.last_login_at), "MMM d, yyyy") : "Never"}
                </td>
                <td className="px-5 py-3 text-xs text-gray-400">
                  {format(new Date(u.created_at), "MMM d, yyyy")}
                </td>
                <td className="px-5 py-3 text-right">
                  {u.id !== session.user_id && (
                    <RemoveUserButton userId={u.id} userName={u.full_name} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
