import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { v4 as uuidv4 } from "uuid";

export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { folder_id, document_id } = await req.json();
  const db = getDb();

  // Check if already bookmarked
  let existing;
  if (folder_id) {
    existing = db.prepare("SELECT id FROM bookmarks WHERE user_id = ? AND folder_id = ?").get(session.user_id, folder_id);
  } else {
    existing = db.prepare("SELECT id FROM bookmarks WHERE user_id = ? AND document_id = ?").get(session.user_id, document_id);
  }

  if (existing) {
    db.prepare("DELETE FROM bookmarks WHERE id = ?").run(existing.id);
    return NextResponse.json({ removed: true });
  }

  db.prepare(`
    INSERT INTO bookmarks (id, user_id, folder_id, document_id)
    VALUES (?, ?, ?, ?)
  `).run(uuidv4(), session.user_id, folder_id || null, document_id || null);

  return NextResponse.json({ added: true });
}
