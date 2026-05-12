import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/index";
import { createSession } from "@/lib/auth";
import { v4 as uuidv4 } from "uuid";
import bcrypt from "bcryptjs";

export async function POST(req) {
  const { token, full_name, password } = await req.json();
  if (!token || !full_name || !password) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const db = getDb();
  const invitation = db.prepare(`
    SELECT * FROM invitations
    WHERE token = ? AND status = 'pending' AND expires_at > datetime('now')
  `).get(token);

  if (!invitation) {
    return NextResponse.json({ error: "Invalid or expired invitation" }, { status: 400 });
  }

  // Get company from data room
  const room = db.prepare("SELECT company_id FROM data_rooms WHERE id = ?").get(invitation.data_room_id);

  // Check if user already exists
  let user = db.prepare("SELECT * FROM users WHERE email = ?").get(invitation.email);

  if (!user) {
    const userId = uuidv4();
    const hash = bcrypt.hashSync(password, 10);
    db.prepare(`
      INSERT INTO users (id, company_id, full_name, email, password_hash, role, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `).run(userId, room?.company_id || null, full_name, invitation.email, hash, invitation.role);
    user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
  }

  // Mark invitation accepted
  db.prepare("UPDATE invitations SET status = 'accepted', accepted_at = datetime('now') WHERE id = ?").run(invitation.id);

  // Create session
  await createSession(user.id);

  return NextResponse.json({ success: true });
}
