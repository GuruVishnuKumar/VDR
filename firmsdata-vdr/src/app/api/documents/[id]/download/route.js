import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { v4 as uuidv4 } from "uuid";

export async function GET(req, { params }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const doc = db.prepare("SELECT * FROM documents WHERE id = ? AND is_deleted = 0").get(params.id);
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const filePath = path.join(process.cwd(), "data", doc.file_path);
  let buffer;
  try {
    buffer = await readFile(filePath);
  } catch {
    return NextResponse.json({ error: "File not found on disk" }, { status: 404 });
  }

  // Audit log
  db.prepare(`
    INSERT INTO audit_logs (id, data_room_id, user_id, activity, resource_type, resource_id, resource_name, ip_address)
    VALUES (?, ?, ?, 'download', 'document', ?, ?, ?)
  `).run(uuidv4(), doc.data_room_id, session.user_id, doc.id, doc.name,
    req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || null);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": doc.mime_type,
      "Content-Disposition": `attachment; filename="${doc.original_name}"`,
    },
  });
}
