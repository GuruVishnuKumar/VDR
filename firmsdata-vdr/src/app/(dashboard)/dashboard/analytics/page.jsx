import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { AnalyticsCharts } from "@/components/analytics/AnalyticsCharts";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!["company_owner", "super_admin", "admin"].includes(session.role)) redirect("/dashboard");

  const db = getDb();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400 * 1000).toISOString();

  const logs = db.prepare(`
    SELECT activity, created_at
    FROM audit_logs
    WHERE company_id = ? AND created_at >= ?
    ORDER BY created_at ASC
  `).all(session.company_id, thirtyDaysAgo);

  // Activity breakdown
  const activityCounts = {};
  logs.forEach((log) => {
    activityCounts[log.activity] = (activityCounts[log.activity] || 0) + 1;
  });
  const activityData = Object.entries(activityCounts).map(([name, value]) => ({ name, value }));

  // Daily activity
  const dailyMap = {};
  logs.forEach((log) => {
    const day = log.created_at.slice(0, 10);
    dailyMap[day] = (dailyMap[day] || 0) + 1;
  });
  const dailyData = Object.entries(dailyMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">Activity overview for the last 30 days</p>
      </div>
      <AnalyticsCharts activityData={activityData} dailyData={dailyData} />
    </div>
  );
}
