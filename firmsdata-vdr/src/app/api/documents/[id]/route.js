import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";

export async function DELETE(req, { params }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  db.prepare(`
    UPDATE documents SET is_deleted = 1, deleted_at = datetime('now'), deleted_by = ?
    WHERE id = ?
  `).run(session.user_id, params.id);

  return NextResponse.json({ success: true });
}
