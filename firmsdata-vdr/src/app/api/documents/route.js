import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";

export async function GET(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get("folder_id");

  const db = getDb();
  const docs = db.prepare(
    "SELECT * FROM documents WHERE folder_id = ? AND is_deleted = 0 ORDER BY created_at DESC"
  ).all(folderId);

  return NextResponse.json(docs);
}
