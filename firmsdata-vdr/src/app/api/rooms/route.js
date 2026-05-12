import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { v4 as uuidv4 } from "uuid";

export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["company_owner", "super_admin", "admin"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { name, description } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: "Name is required" }, { status: 400 });

  const db = getDb();
  const id = uuidv4();
  db.prepare(`
    INSERT INTO data_rooms (id, company_id, name, description, created_by, is_active)
    VALUES (?, ?, ?, ?, ?, 1)
  `).run(id, session.company_id, name.trim(), description || null, session.user_id);

  return NextResponse.json({ success: true, id });
}
