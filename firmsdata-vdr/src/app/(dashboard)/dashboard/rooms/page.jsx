import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { FolderOpen, Calendar, Plus } from "lucide-react";
import { format } from "date-fns";
import { CreateRoomButton } from "@/components/rooms/CreateRoomButton";

export const metadata = { title: "Data Rooms" };

export default async function RoomsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = getDb();
  const rooms = db.prepare(
    "SELECT * FROM data_rooms WHERE company_id = ? AND is_active = 1 ORDER BY created_at DESC"
  ).all(session.company_id);

  const isAdmin = ["company_owner", "super_admin", "admin"].includes(session.role);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Data Rooms</h1>
          <p className="text-sm text-gray-500 mt-1">{rooms.length} workspace{rooms.length !== 1 ? "s" : ""}</p>
        </div>
        {isAdmin && <CreateRoomButton companyId={session.company_id} userId={session.user_id} />}
      </div>

      {rooms.length === 0 && (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <FolderOpen className="h-12 w-12 text-gray-300 mb-4" />
          <h3 className="text-sm font-semibold text-gray-900">No data rooms yet</h3>
          <p className="text-sm text-gray-400 mt-1">Create your first data room to get started.</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room) => (
          <Link
            key={room.id}
            href={`/dashboard/rooms/${room.id}`}
            className="card p-5 hover:shadow-md transition-shadow group"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 border border-brand-100 group-hover:bg-brand-100 transition-colors">
                <FolderOpen className="h-6 w-6 text-brand-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 truncate">{room.name}</h3>
                {room.description && (
                  <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{room.description}</p>
                )}
                <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {format(new Date(room.created_at), "MMM d, yyyy")}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
