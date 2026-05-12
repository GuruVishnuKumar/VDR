import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { v4 as uuidv4 } from "uuid";
import bcrypt from "bcryptjs";

export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["company_owner", "super_admin", "admin"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { email, data_room_id, role } = await req.json();
  if (!email || !data_room_id || !role) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const db = getDb();
  const token = uuidv4();
  const expiresAt = new Date(Date.now() + 7 * 86400 * 1000).toISOString();

  db.prepare(`
    INSERT INTO invitations (id, data_room_id, email, role, token, status, invited_by, expires_at)
    VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)
  `).run(uuidv4(), data_room_id, email, role, token, session.user_id, expiresAt);

  // In production: send email with invite link
  // For dev: return the token so it can be used directly
  const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/invite/accept?token=${token}`;
  console.log(`[INVITE] ${email} → ${inviteUrl}`);

  return NextResponse.json({ success: true, invite_url: inviteUrl });
}
