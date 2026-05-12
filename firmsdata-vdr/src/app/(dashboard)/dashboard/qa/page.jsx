import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db/index";
import { QAView } from "@/components/qa/QAView";

export const metadata = { title: "Q&A" };

export default async function QAPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = getDb();

  const questions = db.prepare(`
    SELECT q.*,
      u.full_name as asker_name, u.email as asker_email,
      a.id as answer_id, a.answer_text, a.created_at as answered_at,
      au.full_name as answerer_name
    FROM questions q
    JOIN users u ON u.id = q.asked_by
    LEFT JOIN answers a ON a.question_id = q.id
    LEFT JOIN users au ON au.id = a.answered_by
    JOIN data_rooms dr ON dr.id = q.data_room_id
    WHERE dr.company_id = ?
    ORDER BY q.created_at DESC
  `).all(session.company_id);

  const rooms = db.prepare(
    "SELECT id, name FROM data_rooms WHERE company_id = ? AND is_active = 1"
  ).all(session.company_id);

  return <QAView user={session} questions={questions} rooms={rooms} />;
}
