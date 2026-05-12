import { formatDistanceToNow } from "date-fns";
import { clsx } from "clsx";

const activityColors = {
  login:    "bg-green-100 text-green-700",
  logout:   "bg-gray-100 text-gray-600",
  upload:   "bg-blue-100 text-blue-700",
  download: "bg-purple-100 text-purple-700",
  view:     "bg-sky-100 text-sky-700",
  delete:   "bg-red-100 text-red-700",
  edit:     "bg-amber-100 text-amber-700",
};

export function RecentActivity({ logs }) {
  return (
    <div className="card">
      <div className="border-b border-gray-100 px-5 py-4">
        <h2 className="text-sm font-semibold text-gray-900">Recent Activity</h2>
      </div>
      <div className="divide-y divide-gray-50">
        {logs.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-gray-400">No recent activity</p>
        )}
        {logs.map((log) => (
          <div key={log.id} className="flex items-start gap-3 px-5 py-3">
            <span className={clsx(
              "mt-0.5 inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize",
              activityColors[log.activity] ?? "bg-gray-100 text-gray-600"
            )}>
              {log.activity.replace("_", " ")}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-700 truncate">
                {log.resource_name || log.resource_type || "—"}
              </p>
              <p className="text-xs text-gray-400">
                {log.full_name && `${log.full_name} · `}
                {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
