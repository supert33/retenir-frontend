"use client";

import { useState, useCallback, useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { updateStudySessionApi, createStudySessionApi, exportIcsUrl, createExam, listExams, evaluateRecall, runPremortem, getAuthHeaders } from "@/lib/api";
import {
  Calendar,
  PanelLeft,
  PanelRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  BookOpen,
  GraduationCap,
  FileText,
  Mic,
  Target,
  Plus,
  X,
  Flag,
} from "lucide-react";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 14 }, (_, i) => i + 7); // 7am - 8pm

const METHOD_ICONS: Record<string, typeof BookOpen> = {
  review: BookOpen,
  quiz: GraduationCap,
  read: FileText,
  lecture: Mic,
};

const METHOD_COLORS: Record<string, string> = {
  review: "#4F8EF7",   // blue
  quiz: "#9B6DFF",     // purple
  read: "#2EC080",     // green
  lecture: "#F5A623",  // amber
};

const DIFFICULTY_OPACITY: Record<string, number> = {
  easy: 0.65,
  medium: 0.85,
  hard: 1,
};

interface NewSessionForm {
  subject: string;
  topic: string;
  method: "review" | "quiz" | "read" | "lecture";
  duration_minutes: number;
  difficulty: "easy" | "medium" | "hard";
  day_of_week: number;
  hour: number;
}

const DEFAULT_FORM: NewSessionForm = {
  subject: "",
  topic: "",
  method: "review",
  duration_minutes: 45,
  difficulty: "medium",
  day_of_week: 0,
  hour: 10,
};

export default function StudyPlanner() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const agentPanelOpen = useAppStore((s) => s.agentPanelOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const toggleAgentPanel = useAppStore((s) => s.toggleAgentPanel);
  const sessions = useAppStore((s) => s.studySessions);
  const upsertStudySession = useAppStore((s) => s.upsertStudySession);
  const pushAgentMessage = useAppStore((s) => s.pushAgentMessage);

  const [weekOffset, setWeekOffset] = useState(0);
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState<NewSessionForm>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [recallText, setRecallText] = useState<Record<string, string>>({});
  const [showExamPanel, setShowExamPanel] = useState(false);
  const [exams, setExams] = useState<Array<{ id: number; subject: string; exam_date: string; notes?: string }>>([]);
  const [examSubject, setExamSubject] = useState("");
  const [examDate, setExamDate] = useState("");
  const [examNotes, setExamNotes] = useState("");
  const [addingExam, setAddingExam] = useState(false);
  const [evaluatingRecallFor, setEvaluatingRecallFor] = useState<string | null>(null);
  const [runningPremortemFor, setRunningPremortemFor] = useState<number | null>(null);

  useEffect(() => {
    listExams().then((res) => setExams(res.exams || [])).catch(() => {});
  }, []);

  const getWeekDates = () => {
    const now = new Date();
    const start = new Date(now);
    start.setDate(now.getDate() - now.getDay() + 1 + weekOffset * 7);
    return DAYS.map((_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  };

  const weekDates = getWeekDates();
  const currentWeekStart = formatWeekStart(weekDates[0]);
  const weekSessions = sessions.filter((session) => session.week_start === currentWeekStart);
  const totalMinutes = weekSessions.reduce((acc, s) => acc + s.duration_minutes, 0);
  const completedMinutes = weekSessions.filter((s) => s.completed).reduce((acc, s) => acc + s.duration_minutes, 0);

  const isOverdue = useCallback((session: { week_start?: string; day_of_week: number; hour: number; completed: boolean }) => {
    if (session.completed) return false;
    const base = session.week_start ? new Date(`${session.week_start}T00:00:00`) : new Date();
    const sessionDate = new Date(base);
    sessionDate.setDate(base.getDate() + session.day_of_week);
    sessionDate.setHours(session.hour + 1, 0, 0, 0); // consider overdue if 1hr past start
    return sessionDate.getTime() < Date.now();
  }, []);

  const toggleComplete = async (id: string) => {
    const current = sessions.find((session) => session.id === id);
    if (!current) return;
    try {
      const response = await updateStudySessionApi(id, { completed: !current.completed });
      upsertStudySession(response.session);
    } catch {
      upsertStudySession({ ...current, completed: !current.completed });
    }
  };

  const handleAddSession = async () => {
    if (!form.subject.trim() || !form.topic.trim()) return;
    setSaving(true);
    try {
      const response = await createStudySessionApi({
        day_of_week: form.day_of_week,
        hour: form.hour,
        subject: form.subject,
        topic: form.topic,
        method: form.method,
        duration_minutes: form.duration_minutes,
        difficulty: form.difficulty,
        completed: false,
        week_start: currentWeekStart,
      });
      upsertStudySession(response.session);
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "success",
        text: `Session added: ${form.subject} — ${form.topic}`,
        timestamp: new Date().toISOString(),
      });
      setShowAddModal(false);
      setForm(DEFAULT_FORM);
    } catch {
      // Fallback: add to store locally
      const localSession = {
        id: crypto.randomUUID(),
        day_of_week: form.day_of_week,
        hour: form.hour,
        subject: form.subject,
        topic: form.topic,
        method: form.method,
        duration_minutes: form.duration_minutes,
        difficulty: form.difficulty,
        completed: false,
        week_start: currentWeekStart,
      };
      upsertStudySession(localSession);
      setShowAddModal(false);
      setForm(DEFAULT_FORM);
    }
    setSaving(false);
  };

  const submitRecall = async (sessionId: string) => {
    const text = recallText[sessionId];
    if (!text) return;
    const session = sessions.find((entry) => entry.id === sessionId);
    if (!session?.note_id) {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "warning",
        text: "This recall session is not linked to a note yet, so it cannot be graded.",
        timestamp: new Date().toISOString(),
      });
      return;
    }

    setEvaluatingRecallFor(sessionId);
    try {
      const result = await evaluateRecall(session.note_id, text);
      const score = typeof result?.score === "number" ? result.score : 0;
      const forgotten = Array.isArray(result?.forgotten) ? result.forgotten.length : 0;
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: score >= 70 ? "success" : "info",
        text: `Recall score: ${score}/100${forgotten ? ` · ${forgotten} gap${forgotten === 1 ? "" : "s"} flagged` : ""}. ${result?.feedback || ""}`.trim(),
        timestamp: new Date().toISOString(),
      });
      setRecallText((prev) => {
        const next = { ...prev };
        delete next[sessionId];
        return next;
      });
    } catch {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: "Recall evaluation failed. Check that the backend and LLM are available.",
        timestamp: new Date().toISOString(),
      });
    } finally {
      setEvaluatingRecallFor(null);
    }
  };

  const handlePremortem = async (exam: { id: number; subject: string; exam_date: string }) => {
    const examDate = new Date(`${exam.exam_date}T00:00:00`);
    const daysUntil = Math.max(1, Math.ceil((examDate.getTime() - Date.now()) / 86400000));
    setRunningPremortemFor(exam.id);
    try {
      const result = await runPremortem(exam.subject, daysUntil);
      const topIssues = Array.isArray(result.failure_modes)
        ? result.failure_modes
            .slice(0, 3)
            .map((mode: { failure_mode?: string; fix?: string }, index: number) => `${index + 1}. ${mode.failure_mode || "Risk"}${mode.fix ? ` -> ${mode.fix}` : ""}`)
            .join(" ")
        : "No clear risks returned.";
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "info",
        text: `Pre-mortem for ${exam.subject}: ${topIssues}`,
        timestamp: new Date().toISOString(),
      });
    } catch {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: `Pre-mortem failed for ${exam.subject}.`,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setRunningPremortemFor(null);
    }
  };

  const handleAddExam = async () => {
    if (!examSubject.trim() || !examDate) return;
    setAddingExam(true);
    try {
      const res = await createExam(examSubject.trim(), examDate, examNotes.trim() || undefined);
      setExams((prev) => [...prev, res.exam]);
      setExamSubject("");
      setExamDate("");
      setExamNotes("");
    } catch {
      alert("Failed to save exam date.");
    } finally {
      setAddingExam(false);
    }
  };

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--bg-primary)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-12 flex-shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2">
          {!sidebarOpen && (
            <button onClick={toggleSidebar} className="p-1 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
              <PanelLeft size={16} strokeWidth={1.5} />
            </button>
          )}
          <Calendar size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
          <span className="text-[13px] font-semibold">Study Planner</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded text-[12px] font-medium"
            style={{ background: "var(--accent-subtle)", color: "var(--accent)", border: "1px solid var(--border)" }}
          >
            <Plus size={13} strokeWidth={1.5} /> Add Session
          </button>
          <button
            onClick={() => setShowExamPanel(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded text-[12px] font-medium"
            style={{ background: "var(--bg-secondary)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}
          >
            <Flag size={13} strokeWidth={1.5} /> Exams
          </button>
          <button
            onClick={async () => {
              try {
                const url = exportIcsUrl();
                const headers = await getAuthHeaders();
                const res = await fetch(url, { headers });
                if (!res.ok) {
                  alert("Failed to export ICS: " + res.statusText);
                  return;
                }
                const blob = await res.blob();
                const link = document.createElement('a');
                link.href = window.URL.createObjectURL(blob);
                link.download = 'retenir-schedule.ics';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              } catch (err) {
                alert('Failed to export ICS');
              }
            }}
            style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-tertiary)',
                     color: 'var(--text-secondary)', fontSize: 12, textDecoration: 'none', display: 'inline-block' }}>
            📅 Export ICS
          </button>
          <button onClick={() => setWeekOffset((w) => w - 1)}
            className="p-1 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
            <ChevronLeft size={16} strokeWidth={1.5} />
          </button>
          <button onClick={() => setWeekOffset(0)}
            className="px-2 py-0.5 rounded text-[12px]"
            style={{ color: weekOffset === 0 ? "var(--accent)" : "var(--text-secondary)", background: weekOffset === 0 ? "var(--accent-subtle)" : "transparent" }}>
            This Week
          </button>
          <button onClick={() => setWeekOffset((w) => w + 1)}
            className="p-1 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
            <ChevronRight size={16} strokeWidth={1.5} />
          </button>
          {!agentPanelOpen && (
            <button onClick={toggleAgentPanel} className="p-1 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
              <PanelRight size={16} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex items-center gap-6 px-4 py-2.5" style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-secondary)" }}>
        <div className="flex items-center gap-2">
          <Clock size={12} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />
          <span className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
            {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m planned
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Target size={12} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
          <span className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
            {Math.floor(completedMinutes / 60)}h {completedMinutes % 60}m done
          </span>
        </div>
        {/* Legend */}
        <div className="flex-1" />
        <div className="flex items-center gap-3">
          {Object.entries(METHOD_COLORS).map(([method, color]) => (
            <div key={method} className="flex items-center gap-1 text-[10px]" style={{ color: "var(--text-muted)" }}>
              <div className="w-2.5 h-2.5 rounded-sm" style={{ background: color }} />
              {method}
            </div>
          ))}
        </div>
        <div className="w-32 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
          <div className="h-full rounded-full transition-all"
            style={{ width: `${totalMinutes ? (completedMinutes / totalMinutes) * 100 : 0}%`, background: "var(--accent)" }}
          />
        </div>
      </div>

      {/* Week grid */}
      <div className="flex-1 overflow-auto">
        <div className="min-w-[700px]">
          {/* Day headers */}
          <div className="grid grid-cols-8 sticky top-0 z-10" style={{ background: "var(--bg-secondary)", borderBottom: "1px solid var(--border)" }}>
            <div className="p-2 text-[11px]" style={{ color: "var(--text-muted)" }} />
            {weekDates.map((date, i) => {
              const isToday = date.toDateString() === new Date().toDateString();
              return (
                <div key={i} className="p-2 text-center">
                  <p className="text-[11px] font-medium" style={{ color: isToday ? "var(--accent)" : "var(--text-muted)" }}>
                    {DAYS[i]}
                  </p>
                  <p className={`text-[13px] font-semibold mt-0.5 ${isToday ? "w-6 h-6 rounded-full mx-auto flex items-center justify-center" : ""}`}
                    style={{
                      color: isToday ? "white" : "var(--text-secondary)",
                      background: isToday ? "var(--accent)" : "transparent",
                    }}>
                    {date.getDate()}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Time slots */}
          {HOURS.map((hour) => (
            <div key={hour} className="grid grid-cols-8" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
              <div className="p-2 text-right pr-3">
                <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                  {hour > 12 ? `${hour - 12}pm` : hour === 12 ? "12pm" : `${hour}am`}
                </span>
              </div>
              {DAYS.map((_, dayIdx) => {
                const slotSessions = weekSessions.filter((s) => s.day_of_week === dayIdx && s.hour === hour);
                return (
                  <div key={dayIdx} className="min-h-[48px] p-0.5 relative" style={{ borderLeft: "1px solid var(--border-subtle)" }}>
                    {slotSessions.map((session) => {
                      const overdue = isOverdue(session);
                      return (
                        <div key={session.id}>
                          <button
                            onClick={() => toggleComplete(session.id)}
                            className="w-full text-left px-2 py-1.5 rounded text-[11px] transition-all hover:brightness-110 mb-0.5 last:mb-0"
                            style={{
                              background: METHOD_COLORS[session.method] || "var(--accent)",
                              opacity: session.completed ? 0.35 : DIFFICULTY_OPACITY[session.difficulty],
                              textDecoration: session.completed ? "line-through" : "none",
                              borderRadius: "var(--radius)",
                              outline: overdue ? "2px solid rgba(255,80,80,0.7)" : "none",
                              outlineOffset: "1px",
                            }}
                          >
                            <div className="flex items-center gap-1 mb-0.5">
                              {(() => {
                                const Icon = METHOD_ICONS[session.method] || BookOpen;
                                return <Icon size={10} strokeWidth={1.5} color="white" />;
                              })()}
                              <span className="font-semibold text-white truncate">{session.subject}</span>
                              {overdue && <span className="text-white/80 text-[9px] ml-auto">overdue</span>}
                            </div>
                            <p className="text-white/70 truncate">{session.topic}</p>
                            <p className="text-white/50 text-[9px] mt-0.5">{session.duration_minutes}min · {session.difficulty}</p>
                          </button>
                          {session.method === 'recall' && (
                            <div style={{ marginTop: 8, padding: '8px 10px', background: 'var(--bg-hover)', borderRadius: 6 }}>
                              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
                                Recall from memory — no notes allowed
                              </div>
                              <textarea
                                placeholder="Write everything you remember about this topic..."
                                style={{ width: '100%', minHeight: 80, padding: 8, borderRadius: 4, border: '1px solid var(--border)',
                                         background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: 13, resize: 'vertical', boxSizing: 'border-box' as const }}
                                onChange={e => setRecallText(prev => ({ ...prev, [session.id]: e.target.value }))}
                              />
                              <button
                                onClick={() => submitRecall(session.id)}
                                disabled={evaluatingRecallFor === session.id}
                                style={{ marginTop: 6, padding: '6px 14px', borderRadius: 6, background: 'var(--accent)', border: 'none',
                                         color: 'white', fontSize: 12, fontWeight: 600, cursor: 'pointer', opacity: evaluatingRecallFor === session.id ? 0.6 : 1 }}>
                                {evaluatingRecallFor === session.id ? 'Grading...' : 'Submit Recall'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))}

          {weekSessions.length === 0 && (
            <div className="p-10 text-center" style={{ color: "var(--text-muted)" }}>
              <p className="text-[13px] font-medium mb-1">No study sessions for this week</p>
              <p className="text-[11px]">
                Generate a study pack from a note, or click{" "}
                <button
                  onClick={() => setShowAddModal(true)}
                  className="font-medium underline"
                  style={{ color: "var(--accent)" }}
                >
                  Add Session
                </button>{" "}
                to plan manually.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add Session Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
          <div
            className="w-full max-w-md p-6 rounded-xl"
            style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>Add Study Session</h2>
              <button onClick={() => { setShowAddModal(false); setForm(DEFAULT_FORM); }}
                className="p-1 rounded" style={{ color: "var(--text-muted)" }}>
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>Subject</label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                  placeholder="e.g. Chemistry"
                  className="w-full px-3 py-2 text-[13px] outline-none"
                  style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)" }}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>Topic</label>
                <input
                  type="text"
                  value={form.topic}
                  onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
                  placeholder="e.g. Krebs Cycle"
                  className="w-full px-3 py-2 text-[13px] outline-none"
                  style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)" }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>Day</label>
                  <select
                    value={form.day_of_week}
                    onChange={(e) => setForm((f) => ({ ...f, day_of_week: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-[13px] outline-none"
                    style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)" }}
                  >
                    {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>Time</label>
                  <select
                    value={form.hour}
                    onChange={(e) => setForm((f) => ({ ...f, hour: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-[13px] outline-none"
                    style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)" }}
                  >
                    {HOURS.map((h) => (
                      <option key={h} value={h}>
                        {h > 12 ? `${h - 12}:00 PM` : h === 12 ? "12:00 PM" : `${h}:00 AM`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>Method</label>
                  <select
                    value={form.method}
                    onChange={(e) => setForm((f) => ({ ...f, method: e.target.value as NewSessionForm["method"] }))}
                    className="w-full px-3 py-2 text-[13px] outline-none"
                    style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)" }}
                  >
                    <option value="review">Review</option>
                    <option value="quiz">Quiz</option>
                    <option value="read">Read</option>
                    <option value="lecture">Lecture</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>Duration</label>
                  <select
                    value={form.duration_minutes}
                    onChange={(e) => setForm((f) => ({ ...f, duration_minutes: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-[13px] outline-none"
                    style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)" }}
                  >
                    {[15, 25, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m}min</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>Difficulty</label>
                  <select
                    value={form.difficulty}
                    onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value as NewSessionForm["difficulty"] }))}
                    className="w-full px-3 py-2 text-[13px] outline-none"
                    style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)" }}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddSession}
                disabled={saving || !form.subject.trim() || !form.topic.trim()}
                className="flex-1 py-2.5 text-[13px] font-semibold rounded disabled:opacity-40 transition-colors"
                style={{ background: "var(--accent)", color: "white" }}
              >
                {saving ? "Adding..." : "Add Session"}
              </button>
              <button
                onClick={() => { setShowAddModal(false); setForm(DEFAULT_FORM); }}
                className="px-4 py-2.5 text-[13px] font-medium rounded"
                style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exam dates panel */}
      {showExamPanel && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-accent)", borderRadius: 12, padding: 24, width: 480, maxHeight: "80vh", overflowY: "auto", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Flag size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                <span className="text-[14px] font-semibold" style={{ color: "var(--text-primary)" }}>Exam Dates</span>
              </div>
              <button onClick={() => setShowExamPanel(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>

            {/* Upcoming exams list */}
            {exams.length > 0 ? (
              <div className="mb-5 flex flex-col gap-2">
                {[...exams].sort((a, b) => a.exam_date.localeCompare(b.exam_date)).map((exam) => (
                  <div key={exam.id} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg"
                    style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}>
                    <div>
                      <div className="text-[13px] font-medium" style={{ color: "var(--text-primary)" }}>{exam.subject}</div>
                      {exam.notes && <div className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>{exam.notes}</div>}
                      <div className="text-[11px] mt-1" style={{ color: "var(--text-muted)" }}>
                        {Math.max(0, Math.ceil((new Date(`${exam.exam_date}T00:00:00`).getTime() - Date.now()) / 86400000))} day(s) remaining
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => void handlePremortem(exam)}
                        disabled={runningPremortemFor === exam.id}
                        className="px-2.5 py-1 rounded text-[11px] font-medium"
                        style={{ background: "var(--accent-subtle)", color: "var(--accent)", opacity: runningPremortemFor === exam.id ? 0.6 : 1 }}
                      >
                        {runningPremortemFor === exam.id ? "Running..." : "Pre-mortem"}
                      </button>
                      <div className="text-[12px] font-semibold tabular-nums" style={{ color: "var(--accent)" }}>
                        {new Date(exam.exam_date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] mb-5" style={{ color: "var(--text-muted)" }}>No exams added yet.</p>
            )}

            {/* Add exam form */}
            <div className="flex flex-col gap-3 pt-4" style={{ borderTop: "1px solid var(--border)" }}>
              <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Add Exam</span>
              <input
                type="text"
                placeholder="Subject (e.g. Calculus II)"
                value={examSubject}
                onChange={(e) => setExamSubject(e.target.value)}
                className="w-full px-3 py-2 text-[13px] outline-none"
                style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)" }}
              />
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full px-3 py-2 text-[13px] outline-none"
                style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)" }}
              />
              <input
                type="text"
                placeholder="Notes (optional)"
                value={examNotes}
                onChange={(e) => setExamNotes(e.target.value)}
                className="w-full px-3 py-2 text-[13px] outline-none"
                style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)" }}
              />
              <button
                onClick={() => void handleAddExam()}
                disabled={addingExam || !examSubject.trim() || !examDate}
                className="py-2 text-[13px] font-semibold rounded disabled:opacity-40"
                style={{ background: "var(--accent)", color: "white" }}
              >
                {addingExam ? "Saving..." : "Add Exam Date"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatWeekStart(date: Date) {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).toISOString().slice(0, 10);
}
