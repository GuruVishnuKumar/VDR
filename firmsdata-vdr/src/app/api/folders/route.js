import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { v4 as uuidv4 } from "uuid";

export async function GET(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const roomId = searchParams.get("room_id");
  const parentId = searchParams.get("parent_id");

  const db = getDb();
  let folders;
  if (parentId === "null" || !parentId) {
    folders = db.prepare(
      "SELECT * FROM folders WHERE data_room_id = ? AND parent_id IS NULL ORDER BY index_number ASC, name ASC"
    ).all(roomId);
  } else {
    folders = db.prepare(
      "SELECT * FROM folders WHERE data_room_id = ? AND parent_id = ? ORDER BY index_number ASC, name ASC"
    ).all(roomId, parentId);
  }

  return NextResponse.json(folders);
}

export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, room_id, parent_id } = await req.json();
  if (!name?.trim() || !room_id) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const db = getDb();
  const id = uuidv4();
  db.prepare(`
    INSERT INTO folders (id, data_room_id, parent_id, name, created_by)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, room_id, parent_id || null, name.trim(), session.user_id);

  return NextResponse.json({ success: true, id });
}
