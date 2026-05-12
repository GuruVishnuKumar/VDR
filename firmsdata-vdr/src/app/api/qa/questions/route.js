import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { v4 as uuidv4 } from "uuid";

export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data_room_id, question_text } = await req.json();
  if (!data_room_id || !question_text?.trim()) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const db = getDb();
  const id = uuidv4();
  db.prepare(`
    INSERT INTO questions (id, data_room_id, asked_by, question_text, status)
    VALUES (?, ?, ?, ?, 'submitted')
  `).run(id, data_room_id, session.user_id, question_text.trim());

  return NextResponse.json({ success: true, id });
}
