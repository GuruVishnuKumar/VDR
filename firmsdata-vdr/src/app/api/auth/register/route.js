import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { getDb } from "@/lib/db/index";

export async function POST(req) {
  const { full_name, company_name, email, password } = await req.json();

  if (!full_name || !company_name || !email || !password) {
    return NextResponse.json({ error: "All fields required" }, { status: 400 });
  }

  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  }

  const db = getDb();

  // Check if email exists
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) {
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  }

  // Create company
  const companyId = uuidv4();
  db.prepare(`
    INSERT INTO companies (id, name, email, is_active)
    VALUES (?, ?, ?, 1)
  `).run(companyId, company_name, email);

  // Create subscription
  const expiresAt = new Date(Date.now() + 365 * 86400 * 1000).toISOString();
  db.prepare(`
    INSERT INTO subscriptions (id, company_id, storage_gb, max_users, status, expires_at)
    VALUES (?, ?, 10, 10, 'active', ?)
  `).run(uuidv4(), companyId, expiresAt);

  // Create user (super_admin by default)
  const userId = uuidv4();
  const passwordHash = bcrypt.hashSync(password, 10);
  db.prepare(`
    INSERT INTO users (id, company_id, full_name, email, password_hash, role, is_active)
    VALUES (?, ?, ?, ?, ?, 'super_admin', 1)
  `).run(userId, companyId, full_name, email, passwordHash);

  // Create watermark config
  db.prepare(`
    INSERT INTO watermark_configs (id, company_id)
    VALUES (?, ?)
  `).run(uuidv4(), companyId);

  return NextResponse.json({ success: true });
}
