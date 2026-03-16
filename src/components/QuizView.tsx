"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useAppStore } from "@/lib/store";
import { generateQuiz as generateQuizApi, submitQuizApi } from "@/lib/api";
import {
  GraduationCap,
  PanelLeft,
  PanelRight,
  Loader2,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  Target,
  Check,
  X,
  History,
  Trash2,
  Save,
} from "lucide-react";

import { listArtifacts, deleteArtifact, saveArtifact } from "@/lib/api";
import type { Quiz, QuizAnalysis, ArtifactRecord } from "@/lib/types";

interface Question {
  id: string;
  text: string;
  type: "multiple_choice" | "true_false" | "short_answer" | "application" | "fill_blank" | "matching" | "application_scenario" | "explain_to_5";
  options?: string[];
  pairs?: { term: string; definition: string }[];
  answer: string;
  revealed: boolean;
  userAnswer: string;
  selectedOption: string | null; // for MC / T-F
  confidence: number; // 1-5
  bloomLevel?: string;
  explanation?: string;
}

const QUESTION_COUNT_OPTIONS = [5, 10, 15, 20];

export default function QuizView() {
  const notes = useAppStore((s) => s.notes);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const agentPanelOpen = useAppStore((s) => s.agentPanelOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const toggleAgentPanel = useAppStore((s) => s.toggleAgentPanel);
  const pushAgentMessage = useAppStore((s) => s.pushAgentMessage);
  const activeQuiz = useAppStore((s) => s.activeQuiz);
  const setActiveQuiz = useAppStore((s) => s.setActiveQuiz);
  const quizAnalysis = useAppStore((s) => s.quizAnalysis);
  const setQuizAnalysis = useAppStore((s) => s.setQuizAnalysis);
  const upsertStudySession = useAppStore((s) => s.upsertStudySession);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [savedQuizzes, setSavedQuizzes] = useState<ArtifactRecord[]>([]);
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState(10);
  const [quizMode, setQuizMode] = useState<'standard' | 'exam_sim' | 'weak_spots' | 'daily_review'>('standard');
  const lastQuizIdRef = useRef<string | null>(null);

  const fetchSavedQuizzes = useCallback(async () => {
    setLoadingSaved(true);
    try {
      const res = await listArtifacts("quiz");
      setSavedQuizzes(res.artifacts);
    } catch (e) {
      console.error("Failed to fetch saved quizzes", e);
    } finally {
      setLoadingSaved(false);
    }
  }, []);

  useEffect(() => {
    fetchSavedQuizzes();
  }, [fetchSavedQuizzes]);

  const mapQuizToQuestions = useCallback((quiz: Quiz): Question[] => {
    return (quiz.questions || []).map((q) => ({
      id: q.id,
      text: q.question,
      type: (q.type || "short_answer") as Question["type"],
      options: q.options,
      pairs: (q as unknown as Record<string, unknown>).pairs as { term: string; definition: string }[] | undefined,
      answer: q.correct_answer || q.explanation || "",
      revealed: false,
      userAnswer: "",
      selectedOption: null,
      confidence: 0,
      bloomLevel: q.bloom_level,
      explanation: q.explanation,
    }));
  }, []);

  // Reload from activeQuiz whenever it changes (track by quiz ID to handle second quiz)
  useEffect(() => {
    if (activeQuiz && activeQuiz.id !== lastQuizIdRef.current) {
      lastQuizIdRef.current = activeQuiz.id;
      setQuizAnalysis(null);
      setQuestions(mapQuizToQuestions(activeQuiz));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuiz, mapQuizToQuestions]);

  const generateQuiz = useCallback(async () => {
    if (selectedNoteIds.length === 0) return;

    setLoading(true);
    try {
      const res = await generateQuizApi(selectedNoteIds, questionCount, quizMode);
      const quiz = res.quiz as Record<string, unknown>;
      const rawQuestions = (quiz.questions || []) as Record<string, unknown>[];

      const normalizedQuiz: Quiz = {
        id: (quiz.id as string) || crypto.randomUUID(),
        title: (quiz.title as string) || "Quiz",
        questions: rawQuestions.map((q, idx) => ({
          id: (q.id as string) || `q-${idx}`,
          question: (q.question as string) || "",
          type: ((q.type as string) || "short_answer") as Quiz["questions"][number]["type"],
          options: q.options as string[] | undefined,
          correct_answer: (q.correct_answer as string) || "",
          bloom_level: (q.bloom_level as string) || "remember",
          explanation: (q.explanation as string) || "",
        })),
        source_note_ids: selectedNoteIds,
        created_at: (quiz.created_at as string) || new Date().toISOString(),
      };
      setActiveQuiz(normalizedQuiz);
      setQuizAnalysis(null);

      const parsed: Question[] = rawQuestions.map((q) => ({
        id: (q.id as string) || crypto.randomUUID(),
        text: (q.question as string) || "",
        type: ((q.type as string) || "short_answer") as Question["type"],
        options: q.options as string[] | undefined,
        pairs: q.pairs as { term: string; definition: string }[] | undefined,
        answer: (q.correct_answer as string) || (q.explanation as string) || "",
        revealed: false,
        userAnswer: "",
        selectedOption: null,
        confidence: 0,
        bloomLevel: (q.bloom_level as string) || "remember",
        explanation: (q.explanation as string) || "",
      }));

      setQuestions(
        parsed.length > 0
          ? parsed
          : [{ id: "q-empty", text: "No questions generated. Try again.", type: "short_answer", answer: "", revealed: false, userAnswer: "", selectedOption: null, confidence: 0 }]
      );

      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "success",
        text: `Quiz generated: ${parsed.length} questions`,
        timestamp: new Date().toISOString(),
      });
    } catch (e: unknown) {
      const is402 = (e as { status?: number })?.status === 402;
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: is402
          ? "⚡ Quiz generation requires a subscription. Go to Settings → Billing to upgrade your plan."
          : "Failed to generate quiz. Is the backend running?",
        timestamp: new Date().toISOString(),
      });
    }
    setLoading(false);
  }, [selectedNoteIds, quizMode, notes, questionCount, pushAgentMessage, setActiveQuiz, setQuizAnalysis, fetchSavedQuizzes]);

  const loadSavedQuiz = useCallback((artifact: ArtifactRecord) => {
    const rawContent = (artifact.content.quiz as any) || artifact.content;
    
    // Normalize if needed (quizzes from artifacts might be missing IDs or metadata)
    const quiz: Quiz = {
      id: artifact.id,
      title: artifact.title || rawContent.title || "Saved Quiz",
      questions: (rawContent.questions || []).map((q: any, idx: number) => ({
        id: q.id || `q-${idx}`,
        question: q.question || "",
        type: q.type || "short_answer",
        options: q.options,
        correct_answer: q.correct_answer || "",
        bloom_level: q.bloom_level,
        explanation: q.explanation || "",
      })),
      source_note_ids: rawContent.source_note_ids || [],
      created_at: artifact.created_at,
    };

    lastQuizIdRef.current = quiz.id;
    setActiveQuiz(quiz);
    setQuizAnalysis(null);
    setQuestions(mapQuizToQuestions(quiz));
    
    pushAgentMessage({
      id: crypto.randomUUID(),
      type: "info",
      text: `Loaded saved quiz: ${quiz.title}`,
      timestamp: new Date().toISOString(),
    });
  }, [setActiveQuiz, setQuizAnalysis, pushAgentMessage, mapQuizToQuestions]);

  const handleSaveQuiz = useCallback(async () => {
    if (!activeQuiz) return;
    setLoading(true);
    try {
      await saveArtifact({
        type: "quiz",
        title: activeQuiz.title || "Manual Quiz",
        content: {
          questions: activeQuiz.questions,
          source_note_ids: activeQuiz.source_note_ids,
        },
        source_task: null
      });
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "success",
        text: "Quiz saved to gallery",
        timestamp: new Date().toISOString(),
      });
      fetchSavedQuizzes();
    } catch (e) {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: "Failed to save quiz",
        timestamp: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  }, [activeQuiz, pushAgentMessage, fetchSavedQuizzes]);

  const handleDeleteSavedQuiz = useCallback(async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this saved quiz?")) return;
    try {
      await deleteArtifact(id);
      setSavedQuizzes(prev => prev.filter(a => a.id !== id));
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "info",
        text: "Quiz deleted",
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: "Failed to delete quiz",
        timestamp: new Date().toISOString(),
      });
    }
  }, [pushAgentMessage]);

  const submitQuiz = useCallback(async () => {
    if (!activeQuiz || questions.length === 0 || loading) return;
    setLoading(true);
    try {
      const response = await submitQuizApi({
        quiz_id: activeQuiz.id,
        title: activeQuiz.title,
        source_note_ids: activeQuiz.source_note_ids,
        answers: questions.map((question) => ({
          question_id: question.id,
          question: question.text,
          correct_answer: question.answer,
          user_answer: question.selectedOption ?? question.userAnswer,
          confidence: question.confidence || 1,
          bloom_level: question.bloomLevel,
          explanation: question.explanation,
        })),
      });
      setQuizAnalysis(response.analysis);
      if (response.analysis.review_session) {
        upsertStudySession(response.analysis.review_session);
      }
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "success",
        text: `Quiz analyzed — ${response.analysis.score}% score`,
        timestamp: new Date().toISOString(),
      });
    } catch {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: "Failed to analyze quiz results",
        timestamp: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  }, [activeQuiz, loading, pushAgentMessage, questions, setQuizAnalysis, upsertStudySession]);

  const answeredCount = questions.filter((q) => q.revealed || q.selectedOption !== null || q.userAnswer.trim().length > 0).length;
  const progress = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--bg-primary)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-6 h-11 border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
        <div className="flex items-center gap-3">
          {!sidebarOpen && (
            <button onClick={toggleSidebar} className="p-1 rounded" style={{ color: "var(--text-muted)" }}>
              <PanelLeft size={16} strokeWidth={1.5} />
            </button>
          )}
          <GraduationCap size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
          <span className="text-xs font-semibold tracking-wide uppercase" style={{ color: "var(--text-muted)" }}>
            Quiz Mode
          </span>
        </div>
        <div className="flex items-center gap-2">
          {questions.length > 0 && (
            <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              {answeredCount}/{questions.length} answered
            </span>
          )}
          {!agentPanelOpen && (
            <button onClick={toggleAgentPanel} className="p-1 rounded" style={{ color: "var(--text-muted)" }}>
              <PanelRight size={16} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {questions.length > 0 && (
        <div className="h-0.5 flex-shrink-0" style={{ background: "var(--border)" }}>
          <div className="h-full transition-all duration-500" style={{ width: `${progress}%`, background: "var(--accent)" }} />
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto px-6 py-8" style={{ maxWidth: 600 }}>
          {/* Note selector */}
          {questions.length === 0 && (
            <>
              <div className="text-center mb-8">
                <GraduationCap size={32} strokeWidth={1} className="mx-auto mb-3" style={{ color: "var(--border-accent)" }} />
                <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--text-primary)" }}>Test Your Knowledge</h2>
                <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>Select one or more notes to generate questions from</p>
              </div>

              {/* Saved Quizzes Gallery */}
              {savedQuizzes.length > 0 && (
                <div className="mb-10">
                  <div className="flex items-center gap-2 mb-3">
                    <History size={14} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />
                    <h3 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Saved Quizzes</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedQuizzes.map((artifact) => (
                      <div
                        key={artifact.id}
                        onClick={() => loadSavedQuiz(artifact)}
                        className="group relative p-3 border cursor-pointer transition-all hover:border-[var(--accent)] hover:bg-[var(--bg-hover)]"
                        style={{ background: "var(--bg-secondary)", borderColor: "var(--border)", borderRadius: "var(--radius)" }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold truncate mb-0.5" style={{ color: "var(--text-primary)" }}>
                              {artifact.title || "Untitled Quiz"}
                            </p>
                            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                              {new Date(artifact.created_at).toLocaleDateString()} • {((artifact.content.quiz as any)?.questions?.length || (artifact.content as any).questions?.length || 0)} questions
                            </p>
                          </div>
                          <button
                            onClick={(e) => handleDeleteSavedQuiz(artifact.id, e)}
                            className="p-1.5 opacity-0 group-hover:opacity-100 transition-opacity rounded hover:bg-[var(--error-subtle)] hover:text-[var(--error)]"
                            style={{ color: "var(--text-muted)" }}
                          >
                            <Trash2 size={13} strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 mb-3">
                <GraduationCap size={14} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />
                <h3 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>New Quiz</h3>
              </div>

              <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
                {([
                  { id: 'standard', label: 'Standard', desc: 'All types' },
                  { id: 'exam_sim', label: 'Exam Sim', desc: 'Timed, no hints' },
                  { id: 'weak_spots', label: 'Weak Spots', desc: 'Previous mistakes' },
                  { id: 'daily_review', label: 'Daily Review', desc: 'Due today' },
                ] as const).map(m => (
                  <button key={m.id} onClick={() => setQuizMode(m.id)}
                    style={{ padding: '6px 12px', borderRadius: 20, border: `1px solid ${quizMode === m.id ? 'var(--accent)' : 'var(--border)'}`,
                             background: quizMode === m.id ? 'var(--accent-subtle)' : 'var(--bg-tertiary)',
                             color: quizMode === m.id ? 'var(--accent)' : 'var(--text-secondary)',
                             fontSize: 12, fontWeight: quizMode === m.id ? 600 : 400, cursor: 'pointer' }}
                    title={m.desc}>
                    {m.label}
                  </button>
                ))}
              </div>

              {notes.length === 0 ? (
                <p className="text-[13px] text-center" style={{ color: "var(--text-muted)" }}>No notes yet. Create some notes first.</p>
              ) : (
                <div className="space-y-1 mb-4">
                  {selectedNoteIds.length > 0 && (
                    <p className="text-[12px] mb-2" style={{ color: "var(--accent)", fontWeight: 600 }}>
                      {selectedNoteIds.length} {selectedNoteIds.length === 1 ? 'note' : 'notes'} selected
                    </p>
                  )}
                  {notes.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => setSelectedNoteIds(prev =>
                        prev.includes(n.id) ? prev.filter(id => id !== n.id) : [...prev, n.id]
                      )}
                      className="w-full flex items-center justify-between px-3 py-2.5 border text-left text-[13px] transition-colors"
                      style={{
                        background: selectedNoteIds.includes(n.id) ? "var(--accent-subtle)" : "var(--bg-secondary)",
                        borderColor: selectedNoteIds.includes(n.id) ? "var(--accent)" : "var(--border)",
                        color: "var(--text-primary)",
                        borderRadius: "var(--radius)",
                      }}
                    >
                      <span className="truncate">{n.title || "Untitled"}</span>
                      {selectedNoteIds.includes(n.id) && <CheckCircle2 size={14} strokeWidth={1.5} style={{ color: "var(--accent)" }} />}
                    </button>
                  ))}
                </div>
              )}

              {/* Question count selector */}
              <div className="flex items-center gap-2 mb-4">
                <span className="text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>Questions:</span>
                {QUESTION_COUNT_OPTIONS.map((count) => (
                  <button
                    key={count}
                    onClick={() => setQuestionCount(count)}
                    className="px-2.5 py-1 text-[12px] font-medium rounded transition-colors"
                    style={{
                      background: questionCount === count ? "var(--accent)" : "var(--bg-secondary)",
                      color: questionCount === count ? "white" : "var(--text-secondary)",
                      border: `1px solid ${questionCount === count ? "var(--accent)" : "var(--border)"}`,
                    }}
                  >
                    {count}
                  </button>
                ))}
              </div>

              <button
                onClick={generateQuiz}
                disabled={selectedNoteIds.length === 0 || loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-[13px] font-semibold disabled:opacity-40 transition-colors"
                style={{ background: "var(--accent)", color: "white", borderRadius: "var(--radius)" }}
              >
                {loading ? <Loader2 size={15} strokeWidth={1.5} className="animate-spin" /> : <GraduationCap size={15} strokeWidth={1.5} />}
                {loading ? "Generating..." : `Generate ${questionCount} Questions`}
              </button>
            </>
          )}

          {/* Questions */}
          {questions.length > 0 && (
            <div className="space-y-4">
              {questions.map((q, i) => (
                <QuestionCard
                  key={q.id}
                  question={q}
                  index={i}
                  onUpdate={(patch) => {
                    const updated = [...questions];
                    updated[i] = { ...updated[i], ...patch };
                    setQuestions(updated);
                  }}
                />
              ))}

              <div className="flex items-center gap-2">
                <button
                  onClick={submitQuiz}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold rounded"
                  style={{ background: "var(--accent)", color: "white", opacity: loading ? 0.6 : 1 }}
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <Target size={14} strokeWidth={1.5} />}
                  Submit Quiz
                </button>
                {activeQuiz && !savedQuizzes.some(s => s.id === activeQuiz.id) && (
                  <button
                    onClick={handleSaveQuiz}
                    disabled={loading}
                    className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium transition-colors"
                    style={{ color: "var(--text-primary)", background: "var(--bg-tertiary)", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}
                  >
                    {loading ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} strokeWidth={1.5} />}
                    Save Quiz
                  </button>
                )}
                <button
                  onClick={() => {
                    setQuestions([]);
                    setSelectedNoteIds([]);
                    setActiveQuiz(null);
                    setQuizAnalysis(null);
                    lastQuizIdRef.current = null;
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium transition-colors"
                  style={{ color: "var(--text-secondary)", background: "var(--bg-secondary)", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}
                >
                  <RotateCcw size={13} strokeWidth={1.5} />
                  New Quiz
                </button>
              </div>

              {quizAnalysis && (
                <>
                  <QuizAnalysisCard analysis={quizAnalysis} />
                  <a
                    href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/quiz/${activeQuiz?.id}/export/anki`}
                    target="_blank" rel="noopener noreferrer"
                    style={{ display: 'inline-block', marginTop: 12, padding: '8px 16px', borderRadius: 6,
                             border: '1px solid var(--border)', background: 'var(--bg-tertiary)',
                             color: 'var(--text-secondary)', fontSize: 13, textDecoration: 'none' }}>
                    Export to Anki
                  </a>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function renderQuestionInput(q: any, userAnswer: string, setAnswer: (a: string) => void, submitted: boolean) {
  if (q.type === 'fill_blank') {
    const parts = (q.text || q.question || '').split('___');
    return (
      <div style={{ lineHeight: 2 }}>
        {parts.map((part: string, i: number) => (
          <span key={i}>
            {part}
            {i < parts.length - 1 && (
              <input value={userAnswer} onChange={e => setAnswer(e.target.value)} disabled={submitted}
                style={{ display: 'inline-block', width: 120, border: 'none', borderBottom: '2px solid var(--accent)', background: 'transparent',
                         color: 'var(--text-primary)', fontSize: 14, padding: '0 4px', outline: 'none' }} />
            )}
          </span>
        ))}
      </div>
    );
  }
  if (q.type === 'matching' && Array.isArray(q.pairs)) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
        <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-muted)' }}>Term</div>
        <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-muted)' }}>Definition</div>
        {q.pairs.map((pair: any, i: number) => (
          <>
            <div key={`t${i}`} style={{ padding: '6px 8px', background: 'var(--bg-hover)', borderRadius: 4, fontSize: 13 }}>{pair.term}</div>
            <div key={`d${i}`} style={{ padding: '6px 8px', background: 'var(--bg-tertiary)', borderRadius: 4, fontSize: 13, color: 'var(--text-secondary)' }}>{pair.definition}</div>
          </>
        ))}
      </div>
    );
  }
  if (q.type === 'application_scenario' || q.type === 'explain_to_5') {
    const label = q.type === 'explain_to_5' ? 'Explain as if to a 5-year-old:' : 'Describe how you would apply this:';
    return (
      <div style={{ marginTop: 8 }}>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>{label}</div>
        <textarea value={userAnswer} onChange={e => setAnswer(e.target.value)} disabled={submitted}
          placeholder="Write your answer here..."
          style={{ width: '100%', minHeight: 80, padding: 8, borderRadius: 6, border: '1px solid var(--border)',
                   background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: 13, resize: 'vertical', boxSizing: 'border-box' }} />
      </div>
    );
  }
  return null; // fall through to existing rendering
}

function QuestionCard({
  question,
  index,
  onUpdate,
}: {
  question: Question;
  index: number;
  onUpdate: (patch: Partial<Question>) => void;
}) {
  return (
    <div
      className="p-5 border transition-all"
      style={{
        background: "var(--bg-secondary)",
        borderColor: question.revealed ? "var(--border-accent)" : "var(--border)",
        borderRadius: "var(--radius)",
      }}
    >
      {/* Question number + text */}
      <div className="flex gap-3 mb-4">
        <span
          className="flex-shrink-0 w-6 h-6 flex items-center justify-center text-[11px] font-bold"
          style={{ background: "var(--accent-subtle)", color: "var(--accent)", borderRadius: "var(--radius)" }}
        >
          {index + 1}
        </span>
        <div className="flex-1">
          {question.type !== 'fill_blank' && (
            <p className="font-medium leading-snug" style={{ color: "var(--text-primary)", fontSize: 15 }}>
              {question.text}
            </p>
          )}
          {question.bloomLevel && (
            <span className="text-[10px] mt-1 inline-block uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              {question.bloomLevel}
            </span>
          )}
        </div>
      </div>

      {/* Type-specific answer input */}
      {question.type === "multiple_choice" && question.options && question.options.length > 0 ? (
        <MultipleChoiceInput
          options={question.options}
          selectedOption={question.selectedOption}
          revealed={question.revealed}
          correctAnswer={question.answer}
          onChange={(opt) => onUpdate({ selectedOption: opt, userAnswer: opt })}
        />
      ) : question.type === "true_false" ? (
        <TrueFalseInput
          selectedOption={question.selectedOption}
          revealed={question.revealed}
          correctAnswer={question.answer}
          onChange={(opt) => onUpdate({ selectedOption: opt, userAnswer: opt })}
        />
      ) : (question.type === "fill_blank" || question.type === "matching" || question.type === "application_scenario" || question.type === "explain_to_5") ? (
        renderQuestionInput(question, question.userAnswer, (a) => onUpdate({ userAnswer: a }), question.revealed)
      ) : (
        <textarea
          value={question.userAnswer}
          onChange={(e) => onUpdate({ userAnswer: e.target.value })}
          placeholder="Type your answer..."
          className="w-full px-3 py-2 text-[13px] outline-none resize-none"
          style={{
            background: "var(--bg-tertiary)",
            border: "1px solid var(--border)",
            color: "var(--text-primary)",
            borderRadius: "var(--radius)",
            fontFamily: "var(--font-mono)",
            minHeight: 56,
          }}
        />
      )}

      {/* Confidence selector */}
      <div className="flex items-center gap-3 mt-3">
        <span className="text-[10px] uppercase tracking-widest font-medium flex-shrink-0" style={{ color: "var(--text-muted)" }}>
          Confidence
        </span>
        <div className="flex gap-1">
          {([
            [1, "😰", "Guessing"],
            [2, "😕", "Unsure"],
            [3, "🙂", "Okay"],
            [4, "😊", "Confident"],
            [5, "🎯", "Certain"],
          ] as [number, string, string][]).map(([level, emoji, label]) => (
            <button
              key={level}
              onClick={() => onUpdate({ confidence: question.confidence === level ? 0 : level })}
              title={label}
              className="flex flex-col items-center gap-0.5 px-2 py-1 rounded transition-all"
              style={{
                cursor: "pointer",
                background: question.confidence >= level
                  ? level <= 2 ? "var(--error-subtle)" : level <= 3 ? "var(--warning-subtle)" : "var(--success-subtle)"
                  : "transparent",
                border: `1px solid ${question.confidence >= level
                  ? level <= 2 ? "var(--error)" : level <= 3 ? "var(--warning)" : "var(--success)"
                  : "var(--border)"}`,
              }}
            >
              <span style={{ fontSize: 14 }}>{emoji}</span>
              <span className="text-[9px]" style={{
                color: question.confidence >= level
                  ? level <= 2 ? "var(--error)" : level <= 3 ? "var(--warning)" : "var(--success)"
                  : "var(--text-muted)",
              }}>{level}</span>
            </button>
          ))}
        </div>
        {question.confidence > 0 && (
          <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            {["", "Guessing", "Unsure", "Okay", "Confident", "Certain"][question.confidence]}
          </span>
        )}
      </div>

      {/* Reveal / Answer */}
      {!question.revealed ? (
        <button
          onClick={() => onUpdate({ revealed: true })}
          className="mt-3 flex items-center gap-1 text-[11px] font-medium transition-colors"
          style={{ color: "var(--accent)" }}
        >
          <ChevronRight size={13} strokeWidth={1.5} /> Reveal Answer
        </button>
      ) : (
        <div
          className="mt-3 px-3 py-2.5 text-[13px] leading-relaxed"
          style={{ background: "var(--accent-subtle)", color: "var(--text-secondary)", borderRadius: "var(--radius)", borderLeft: "2px solid var(--accent)" }}
        >
          <p className="font-medium mb-0.5" style={{ color: "var(--text-primary)" }}>Correct: {question.answer}</p>
          {question.explanation && <p className="text-[12px]">{question.explanation}</p>}
        </div>
      )}
    </div>
  );
}

function MultipleChoiceInput({
  options,
  selectedOption,
  revealed,
  correctAnswer,
  onChange,
}: {
  options: string[];
  selectedOption: string | null;
  revealed: boolean;
  correctAnswer: string;
  onChange: (opt: string) => void;
}) {
  return (
    <div className="space-y-2">
      {options.map((opt, i) => {
        const isSelected = selectedOption === opt;
        const isCorrect = revealed && opt.toLowerCase() === correctAnswer.toLowerCase();
        const isWrong = revealed && isSelected && !isCorrect;

        return (
          <button
            key={i}
            onClick={() => !revealed && onChange(opt)}
            disabled={revealed}
            className="w-full text-left px-3 py-2.5 text-[13px] border rounded transition-all flex items-center gap-2"
            style={{
              background: isCorrect ? "var(--success-subtle)" : isWrong ? "var(--error-subtle)" : isSelected ? "var(--accent-subtle)" : "var(--bg-tertiary)",
              borderColor: isCorrect ? "var(--success)" : isWrong ? "var(--error)" : isSelected ? "var(--accent)" : "var(--border)",
              color: "var(--text-primary)",
              borderRadius: "var(--radius)",
              cursor: revealed ? "default" : "pointer",
            }}
          >
            <span
              className="flex-shrink-0 w-5 h-5 flex items-center justify-center text-[10px] font-bold rounded-full"
              style={{ background: isSelected ? "var(--accent)" : "var(--border)", color: isSelected ? "white" : "var(--text-muted)" }}
            >
              {String.fromCharCode(65 + i)}
            </span>
            <span className="flex-1">{opt}</span>
            {isCorrect && <Check size={14} strokeWidth={2} style={{ color: "var(--success)", flexShrink: 0 }} />}
            {isWrong && <X size={14} strokeWidth={2} style={{ color: "var(--error)", flexShrink: 0 }} />}
          </button>
        );
      })}
    </div>
  );
}

function TrueFalseInput({
  selectedOption,
  revealed,
  correctAnswer,
  onChange,
}: {
  selectedOption: string | null;
  revealed: boolean;
  correctAnswer: string;
  onChange: (opt: string) => void;
}) {
  const correctLower = correctAnswer.toLowerCase();
  const isCorrectAnswer = (opt: string) => revealed && opt.toLowerCase() === correctLower;
  const isWrongAnswer = (opt: string) => revealed && selectedOption?.toLowerCase() === opt.toLowerCase() && !isCorrectAnswer(opt);

  return (
    <div className="flex gap-3">
      {["True", "False"].map((opt) => {
        const isSelected = selectedOption?.toLowerCase() === opt.toLowerCase();
        const isCorrect = isCorrectAnswer(opt);
        const isWrong = isWrongAnswer(opt);

        return (
          <button
            key={opt}
            onClick={() => !revealed && onChange(opt)}
            disabled={revealed}
            className="flex-1 py-3 text-[14px] font-semibold border rounded transition-all flex items-center justify-center gap-2"
            style={{
              background: isCorrect ? "var(--success-subtle)" : isWrong ? "var(--error-subtle)" : isSelected ? "var(--accent-subtle)" : "var(--bg-tertiary)",
              borderColor: isCorrect ? "var(--success)" : isWrong ? "var(--error)" : isSelected ? "var(--accent)" : "var(--border)",
              color: isSelected ? "var(--accent)" : "var(--text-primary)",
              borderRadius: "var(--radius)",
              cursor: revealed ? "default" : "pointer",
            }}
          >
            {isCorrect && <Check size={15} strokeWidth={2} style={{ color: "var(--success)" }} />}
            {isWrong && <X size={15} strokeWidth={2} style={{ color: "var(--error)" }} />}
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function QuizAnalysisCard({ analysis }: { analysis: QuizAnalysis }) {
  const bloomEntries = Object.entries(analysis.bloom_breakdown);
  const scoreColor = analysis.score >= 80 ? "var(--success)" : analysis.score >= 60 ? "var(--warning)" : "var(--error)";

  return (
    <div className="p-4 border rounded-lg" style={{ background: "var(--bg-secondary)", borderColor: "var(--border)" }}>
      <div className="flex items-center gap-3 mb-3">
        <div
          className="text-2xl font-bold"
          style={{ color: scoreColor }}
        >
          {analysis.score}%
        </div>
        <div>
          <p className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>
            {analysis.correct}/{analysis.total} correct
          </p>
          <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
            Confidence alignment: {Math.round(analysis.confidence_alignment * 100)}%
          </p>
        </div>
      </div>

      {bloomEntries.length > 0 && (
        <div className="mt-3 space-y-1">
          <p className="text-[10px] uppercase tracking-[0.08em] font-semibold mb-2" style={{ color: "var(--text-muted)" }}>
            Bloom's Breakdown
          </p>
          {bloomEntries.map(([label, value]) => (
            <div key={label} className="flex items-center gap-2 text-[11px]">
              <span className="w-20 capitalize" style={{ color: "var(--text-muted)" }}>{label}</span>
              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${value.total ? (value.correct / value.total) * 100 : 0}%`, background: "var(--accent)" }}
                />
              </div>
              <span style={{ color: "var(--text-muted)" }}>{value.correct}/{value.total}</span>
            </div>
          ))}
        </div>
      )}

      {analysis.weak_areas.length > 0 && (
        <div className="mt-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] mb-2" style={{ color: "var(--text-muted)" }}>
            Weak Areas
          </p>
          <div className="space-y-2">
            {analysis.weak_areas.slice(0, 3).map((item) => (
              <div key={item.question_id} className="px-3 py-2 rounded text-[12px]" style={{ background: "var(--bg-tertiary)", borderLeft: "2px solid var(--error)" }}>
                <p style={{ color: "var(--text-secondary)" }}>{item.question}</p>
                <p className="mt-0.5 font-medium" style={{ color: "var(--text-primary)" }}>
                  ✓ {item.correct_answer || item.explanation || "Review source note"}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="mt-3 text-[12px] font-medium" style={{ color: "var(--accent)" }}>{analysis.recommended_action}</p>
    </div>
  );
}
