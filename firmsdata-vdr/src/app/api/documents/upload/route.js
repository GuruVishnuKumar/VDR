import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { v4 as uuidv4 } from "uuid";
import { sanitizeFilename } from "@/lib/utils";

export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get("file");
  const folderId = formData.get("folder_id");
  const roomId = formData.get("room_id");

  if (!file || !folderId || !roomId) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const safeName = sanitizeFilename(file.name);
  const fileId = uuidv4();
  const uploadDir = path.join(process.cwd(), "data", "uploads", roomId, folderId);
  await mkdir(uploadDir, { recursive: true });

  const filePath = path.join(uploadDir, `${fileId}_${safeName}`);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  // Store relative path
  const relPath = path.join("uploads", roomId, folderId, `${fileId}_${safeName}`);

  const db = getDb();
  db.prepare(`
    INSERT INTO documents (id, folder_id, data_room_id, name, original_name, file_path, file_size, mime_type, uploaded_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(fileId, folderId, roomId, safeName, file.name, relPath, file.size, file.type || "application/octet-stream", session.user_id);

  // Audit log
  db.prepare(`
    INSERT INTO audit_logs (id, data_room_id, user_id, activity, resource_type, resource_id, resource_name)
    VALUES (?, ?, ?, 'upload', 'document', ?, ?)
  `).run(uuidv4(), roomId, session.user_id, fileId, safeName);

  return NextResponse.json({ success: true, id: fileId });
}
