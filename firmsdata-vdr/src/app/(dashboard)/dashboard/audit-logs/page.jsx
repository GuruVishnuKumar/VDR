import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { format } from "date-fns";
import { clsx } from "clsx";

export const metadata = { title: "Audit Logs" };

const activityColors = {
  login:    "bg-green-100 text-green-700",
  logout:   "bg-gray-100 text-gray-600",
  upload:   "bg-blue-100 text-blue-700",
  download: "bg-purple-100 text-purple-700",
  view:     "bg-sky-100 text-sky-700",
  delete:   "bg-red-100 text-red-700",
  edit:     "bg-amber-100 text-amber-700",
};

export default async function AuditLogsPage({ searchParams }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!["company_owner", "super_admin", "admin"].includes(session.role)) redirect("/dashboard");

  const page = parseInt(searchParams?.page ?? "1", 10);
  const pageSize = 50;
  const offset = (page - 1) * pageSize;
  const activityFilter = searchParams?.activity || null;

  const db = getDb();

  let query = `
    SELECT al.*, u.full_name, u.email
    FROM audit_logs al
    LEFT JOIN users u ON u.id = al.user_id
    WHERE al.company_id = ?
  `;
  const args = [session.company_id];

  if (activityFilter) {
    query += " AND al.activity = ?";
    args.push(activityFilter);
  }

  const countRow = db.prepare(query.replace("al.*, u.full_name, u.email", "COUNT(*) as c")).get(...args);
  const total = countRow?.c ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  query += " ORDER BY al.created_at DESC LIMIT ? OFFSET ?";
  const logs = db.prepare(query).all(...args, pageSize, offset);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
          <p className="text-sm text-gray-500 mt-1">{total} total events</p>
        </div>
        <a href="/api/audit-logs/export" className="btn-secondary" download>Export CSV</a>
      </div>

      {/* Filter */}
      <div className="card p-4">
        <form className="flex gap-3 flex-wrap">
          <select name="activity" defaultValue={activityFilter || ""} className="input w-auto text-sm">
            <option value="">All activities</option>
            {["login","logout","upload","download","view","print","edit","delete","restore","user_invite","user_remove"].map((a) => (
              <option key={a} value={a}>{a.replace("_", " ")}</option>
            ))}
          </select>
          <button type="submit" className="btn-primary text-sm">Filter</button>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Activity</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">User</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Resource</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">IP Address</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <span className={clsx("badge capitalize", activityColors[log.activity] || "bg-gray-100 text-gray-600")}>
                      {log.activity.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-gray-900">{log.full_name || "—"}</p>
                    <p className="text-xs text-gray-400">{log.email || ""}</p>
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-gray-700">{log.resource_name || "—"}</p>
                    <p className="text-xs text-gray-400 capitalize">{log.resource_type || ""}</p>
                  </td>
                  <td className="px-5 py-3 text-gray-400 font-mono text-xs">{log.ip_address || "—"}</td>
                  <td className="px-5 py-3 text-gray-400 text-xs whitespace-nowrap">
                    {format(new Date(log.created_at), "MMM d, yyyy, h:mm:ss a")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="border-t border-gray-100 px-5 py-3 flex items-center justify-between text-sm">
            <p className="text-gray-400">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              {page > 1 && <a href={`?page=${page - 1}`} className="btn-secondary py-1 px-3 text-xs">Previous</a>}
              {page < totalPages && <a href={`?page=${page + 1}`} className="btn-primary py-1 px-3 text-xs">Next</a>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
