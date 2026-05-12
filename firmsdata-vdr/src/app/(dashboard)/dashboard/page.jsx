import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { StorageUsage } from "@/components/dashboard/StorageUsage";
import { FolderOpen, Users, MessageSquare, HardDrive } from "lucide-react";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = getDb();

  const roomCount = db.prepare(
    "SELECT COUNT(*) as c FROM data_rooms WHERE company_id = ? AND is_active = 1"
  ).get(session.company_id)?.c ?? 0;

  const userCount = db.prepare(
    "SELECT COUNT(*) as c FROM users WHERE company_id = ? AND is_active = 1"
  ).get(session.company_id)?.c ?? 0;

  const openQA = db.prepare(`
    SELECT COUNT(*) as c FROM questions q
    JOIN data_rooms dr ON dr.id = q.data_room_id
    WHERE dr.company_id = ? AND q.status = 'submitted'
  `).get(session.company_id)?.c ?? 0;

  const recentLogs = db.prepare(`
    SELECT al.*, u.full_name, u.email
    FROM audit_logs al
    LEFT JOIN users u ON u.id = al.user_id
    WHERE al.company_id = ?
    ORDER BY al.created_at DESC
    LIMIT 10
  `).all(session.company_id);

  const subscription = db.prepare(
    "SELECT * FROM subscriptions WHERE company_id = ? ORDER BY created_at DESC LIMIT 1"
  ).get(session.company_id);

  const storageTotalGb = subscription?.storage_gb ?? 10;
  // Calculate actual storage from documents
  const storageRow = db.prepare(`
    SELECT COALESCE(SUM(d.file_size), 0) as total
    FROM documents d
    JOIN data_rooms dr ON dr.id = d.data_room_id
    WHERE dr.company_id = ? AND d.is_deleted = 0
  `).get(session.company_id);
  const storageUsedGb = (storageRow?.total ?? 0) / (1024 ** 3);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {session.full_name.split(" ")[0]}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Here&apos;s what&apos;s happening in your data room today.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard title="Data Rooms" value={roomCount} icon={FolderOpen} color="brand" href="/dashboard/rooms" />
        <StatsCard title="Total Users" value={userCount} icon={Users} color="blue" href="/dashboard/users" />
        <StatsCard title="Open Questions" value={openQA} icon={MessageSquare} color="amber" href="/dashboard/qa" />
        <StatsCard title="Storage Used" value={`${storageUsedGb.toFixed(2)} / ${storageTotalGb} GB`} icon={HardDrive} color="green" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentActivity logs={recentLogs} />
        </div>
        <div>
          <StorageUsage used={storageUsedGb} total={storageTotalGb} />
        </div>
      </div>
    </div>
  );
}
