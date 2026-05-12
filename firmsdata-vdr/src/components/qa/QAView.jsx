"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Plus, X, CheckCircle, Clock } from "lucide-react";
import { clsx } from "clsx";
import { format } from "date-fns";

const statusConfig = {
  submitted: { label: "Submitted", icon: Clock, className: "bg-amber-50 text-amber-700" },
  answered:  { label: "Answered",  icon: CheckCircle, className: "bg-green-50 text-green-700" },
  closed:    { label: "Closed",    icon: X, className: "bg-gray-100 text-gray-600" },
};

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="card w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function QAView({ user, questions, rooms }) {
  const router = useRouter();
  const isAdmin = ["company_owner", "super_admin", "admin", "sub_admin"].includes(user.role);

  const [showNew, setShowNew] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [answering, setAnswering] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");

  const { register: regQ, handleSubmit: handleQ, reset: resetQ, formState: { errors: errQ, isSubmitting: subQ } } = useForm();
  const { register: regA, handleSubmit: handleA, reset: resetA, formState: { errors: errA, isSubmitting: subA } } = useForm();

  const submitQuestion = async (data) => {
    const res = await fetch("/api/qa/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) { toast.error("Failed to submit question"); return; }
    toast.success("Question submitted");
    resetQ();
    setShowNew(false);
    router.refresh();
  };

  const submitAnswer = async (data) => {
    const res = await fetch(`/api/qa/questions/${answering.id}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) { toast.error("Failed to post answer"); return; }
    toast.success("Answer posted");
    resetA();
    setAnswering(null);
    router.refresh();
  };

  const filtered = statusFilter === "all" ? questions : questions.filter((q) => q.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Q&amp;A</h1>
          <p className="text-sm text-gray-500 mt-1">{questions.length} question{questions.length !== 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Question
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {["all", "submitted", "answered", "closed"].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={clsx(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors capitalize",
              statusFilter === s ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            )}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-100 bg-gray-50">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">S.No</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Question</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Asked By</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Asked On</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Status</th>
              <th className="px-5 py-3 text-right text-xs font-medium text-gray-400 uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-400">No questions found</td></tr>
            )}
            {filtered.map((q, i) => {
              const status = statusConfig[q.status] || statusConfig.submitted;
              const StatusIcon = status.icon;
              return (
                <tr key={q.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                  <td className="px-5 py-3 max-w-xs"><p className="truncate text-gray-900">{q.question_text}</p></td>
                  <td className="px-5 py-3 text-gray-700">{q.asker_name}</td>
                  <td className="px-5 py-3 text-gray-400 text-xs whitespace-nowrap">
                    {format(new Date(q.created_at), "MMM d, yyyy, h:mm a")}
                  </td>
                  <td className="px-5 py-3">
                    <span className={clsx("badge flex items-center gap-1 w-fit", status.className)}>
                      <StatusIcon className="h-3 w-3" />{status.label}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button onClick={() => setViewing(q)} className="text-xs text-brand-600 hover:underline mr-2">View</button>
                    {isAdmin && q.status === "submitted" && (
                      <button onClick={() => setAnswering(q)} className="text-xs text-green-600 hover:underline">Answer</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* New Question Modal */}
      {showNew && (
        <Modal title="New Question" onClose={() => setShowNew(false)}>
          <form onSubmit={handleQ(submitQuestion)} className="space-y-4">
            <div>
              <label className="label">Data Room</label>
              <select className="input" {...regQ("data_room_id", { required: "Select a data room" })}>
                <option value="">Select a data room…</option>
                {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              {errQ.data_room_id && <p className="mt-1 text-xs text-red-600">{errQ.data_room_id.message}</p>}
            </div>
            <div>
              <label className="label">Question</label>
              <textarea className="input resize-none" rows={4} placeholder="Type your question…"
                {...regQ("question_text", { required: "Question is required", minLength: { value: 10, message: "At least 10 characters" } })} />
              {errQ.question_text && <p className="mt-1 text-xs text-red-600">{errQ.question_text.message}</p>}
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowNew(false)} className="btn-secondary flex-1">Cancel</button>
              <button type="submit" disabled={subQ} className="btn-primary flex-1">{subQ ? "Submitting…" : "Submit"}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Modal */}
      {viewing && (
        <Modal title="View Q&A" onClose={() => setViewing(null)}>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-gray-400 uppercase mb-1">Question</p>
              <p className="text-sm text-gray-900 bg-gray-50 rounded-lg p-3">{viewing.question_text}</p>
            </div>
            {viewing.answer_text && (
              <div>
                <p className="text-xs font-medium text-gray-400 uppercase mb-1">Answer</p>
                <p className="text-sm text-gray-900 bg-green-50 rounded-lg p-3">{viewing.answer_text}</p>
                <p className="text-xs text-gray-400 mt-1">
                  Answered by {viewing.answerer_name} on {format(new Date(viewing.answered_at), "MMM d, yyyy, h:mm a")}
                </p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Answer Modal */}
      {answering && (
        <Modal title="Answer Question" onClose={() => setAnswering(null)}>
          <div className="mb-4 bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-400 mb-1">Question</p>
            <p className="text-sm text-gray-900">{answering.question_text}</p>
          </div>
          <form onSubmit={handleA(submitAnswer)} className="space-y-4">
            <div>
              <label className="label">Answer</label>
              <textarea className="input resize-none" rows={4} placeholder="Type your answer…"
                {...regA("answer_text", { required: "Answer is required", minLength: { value: 5, message: "At least 5 characters" } })} />
              {errA.answer_text && <p className="mt-1 text-xs text-red-600">{errA.answer_text.message}</p>}
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setAnswering(null)} className="btn-secondary flex-1">Cancel</button>
              <button type="submit" disabled={subA} className="btn-primary flex-1">{subA ? "Posting…" : "Post Answer"}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
