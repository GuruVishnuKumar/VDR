import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { DocumentsView } from "@/components/documents/DocumentsView";

export async function generateMetadata({ params }) {
  const db = getDb();
  const room = db.prepare("SELECT name FROM data_rooms WHERE id = ?").get(params.roomId);
  return { title: room?.name ?? "Data Room" };
}

export default async function RoomPage({ params }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = getDb();
  const room = db.prepare("SELECT * FROM data_rooms WHERE id = ?").get(params.roomId);
  if (!room) notFound();

  const folders = db.prepare(
    "SELECT * FROM folders WHERE data_room_id = ? AND parent_id IS NULL ORDER BY index_number ASC, name ASC"
  ).all(params.roomId);

  return (
    <DocumentsView
      room={room}
      user={session}
      initialFolders={folders}
    />
  );
}
