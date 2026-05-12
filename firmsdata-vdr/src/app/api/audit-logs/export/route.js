import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["company_owner", "super_admin", "admin"].includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const logs = db.prepare(`
    SELECT al.*, u.full_name, u.email
    FROM audit_logs al
    LEFT JOIN users u ON u.id = al.user_id
    WHERE al.company_id = ?
    ORDER BY al.created_at DESC
    LIMIT 10000
  `).all(session.company_id);

  const headers = ["Timestamp", "Activity", "User Name", "User Email", "Resource Type", "Resource Name", "IP Address"];
  const rows = logs.map((log) => [
    log.created_at,
    log.activity,
    log.full_name || "",
    log.email || "",
    log.resource_type || "",
    log.resource_name || "",
    log.ip_address || "",
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="audit-logs-${Date.now()}.csv"`,
    },
  });
}
