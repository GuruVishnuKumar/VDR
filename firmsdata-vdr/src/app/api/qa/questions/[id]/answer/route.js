import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { v4 as uuidv4 } from "uuid";

export async function POST(req, { params }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["company_owner", "super_admin", "admin", "sub_admin"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { answer_text } = await req.json();
  if (!answer_text?.trim()) return NextResponse.json({ error: "Answer required" }, { status: 400 });

  const db = getDb();
  db.prepare(`
    INSERT INTO answers (id, question_id, answered_by, answer_text)
    VALUES (?, ?, ?, ?)
  `).run(uuidv4(), params.id, session.user_id, answer_text.trim());

  db.prepare("UPDATE questions SET status = 'answered', updated_at = datetime('now') WHERE id = ?").run(params.id);

  return NextResponse.json({ success: true });
}
