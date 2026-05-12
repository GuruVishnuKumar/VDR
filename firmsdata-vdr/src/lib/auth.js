import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db/index";
import { v4 as uuidv4 } from "uuid";

const SECRET = new TextEncoder().encode(
  process.env.AUTH_SECRET || "change-me-to-a-32-char-secret-key!!"
);
const COOKIE_NAME = "vdr_session";
const SESSION_DAYS = 7;

// ── Token helpers ──────────────────────────────────────────────

export async function signToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(SECRET);
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload;
  } catch {
    return null;
  }
}

// ── Session helpers ────────────────────────────────────────────

export async function createSession(userId) {
  const token = await signToken({ sub: userId, jti: uuidv4() });
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();

  const db = getDb();
  db.prepare(`
    INSERT INTO sessions (id, user_id, token, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(uuidv4(), userId, token, expiresAt);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });

  return token;
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  const db = getDb();
  const session = db.prepare(`
    SELECT s.*, u.id as user_id, u.full_name, u.email, u.role,
           u.company_id, u.is_active, u.avatar_url
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > datetime('now')
  `).get(token);

  if (!session || !session.is_active) return null;
  return session;
}

export async function deleteSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    const db = getDb();
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    cookieStore.delete(COOKIE_NAME);
  }
}

// ── User helpers ───────────────────────────────────────────────

export function getUserById(id) {
  const db = getDb();
  return db.prepare(`
    SELECT u.*, c.name as company_name
    FROM users u
    LEFT JOIN companies c ON c.id = u.company_id
    WHERE u.id = ?
  `).get(id);
}

export function isAdminRole(role) {
  return ["company_owner", "super_admin", "admin", "sub_admin"].includes(role);
}
