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
import MarkdownRenderer from "@/components/MarkdownRenderer";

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
  const [questionCount, setQuestionCount] = useState<number | "">(10);
  const [isCustomCount, setIsCustomCount] = useState(false);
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
      const res = await generateQuizApi(selectedNoteIds, Number(questionCount) || 10, quizMode);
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
            <span className="text-base" style={{ color: "var(--text-muted)" }}>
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
        <div className="w-full max-w-[1128px] mx-auto px-6 md:px-12 py-8">
          {/* Note selector */}
          {questions.length === 0 && (
            <>
              <div className="text-center mb-12">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 bg-[var(--accent-subtle)] text-[var(--accent)]">
                  <GraduationCap size={32} strokeWidth={1.5} />
                </div>
                <h2 className="text-3xl font-bold mb-3 tracking-tight text-[var(--text-primary)]">Test Your Knowledge</h2>
                <p className="text-base text-[var(--text-secondary)]">Select source notes to generate a personalized quiz</p>
              </div>

              {/* Saved Quizzes Gallery */}
              <div className="mb-14">
                <div className="flex items-center gap-2 mb-6">
                  <History size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                  <h3 className="text-base font-bold tracking-wide" style={{ color: "var(--text-primary)" }}>Saved Quizzes</h3>
                </div>
                
                {savedQuizzes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-10 border border-dashed rounded-xl" style={{ borderColor: "var(--border)", background: "var(--bg-secondary)" }}>
                    <p className="text-sm font-medium text-center" style={{ color: "var(--text-muted)" }}>
                      No quizzes saved yet. Complete a quiz to see it here!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {savedQuizzes.map((artifact) => (
                      <div
                        key={artifact.id}
                        onClick={() => loadSavedQuiz(artifact)}
                        className="group relative p-6 border cursor-pointer transition-all hover:-translate-y-1 hover:shadow-md rounded-xl"
                        style={{ background: "var(--bg-secondary)", borderColor: "var(--border)" }}
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <p className="text-base font-semibold truncate flex-1" style={{ color: "var(--text-primary)" }}>
                            {artifact.title || "Untitled Quiz"}
                          </p>
                          <button
                            onClick={(e) => handleDeleteSavedQuiz(artifact.id, e)}
                            className="p-1.5 -mr-1.5 -mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity rounded-md hover:bg-[var(--error-subtle)] hover:text-[var(--error)]"
                            style={{ color: "var(--text-muted)", flexShrink: 0 }}
                          >
                            <Trash2 size={14} strokeWidth={2} />
                          </button>
                        </div>
                        <div className="flex items-center text-sm font-medium" style={{ color: "var(--text-muted)" }}>
                          <History size={13} strokeWidth={2} className="mr-1.5 flex-shrink-0" />
                          <span className="truncate">
                            {new Date(artifact.created_at).toLocaleDateString()} • {((artifact.content.quiz as any)?.questions?.length || (artifact.content as any).questions?.length || 0)} questions
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 1: Source Material */}
              <div className="mb-12">
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex items-center justify-center w-6 h-6 rounded bg-[var(--text-primary)] text-[var(--bg-primary)] text-xs font-bold">1</div>
                  <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">Select Source Notes</h3>
                </div>

                {notes.length === 0 ? (
                  <p className="text-sm text-center p-8 border border-dashed rounded-xl text-[var(--text-muted)] border-[var(--border)]">
                    No notes available. Create some notes first to generate a quiz.
                  </p>
                ) : (
                  <div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {notes.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => setSelectedNoteIds(prev =>
                            prev.includes(n.id) ? prev.filter(id => id !== n.id) : [...prev, n.id]
                          )}
                          className="surface-card p-4 text-left group transition-all"
                          style={{
                            borderColor: selectedNoteIds.includes(n.id) ? "var(--accent)" : "var(--border)",
                            boxShadow: selectedNoteIds.includes(n.id) ? "0 0 0 1px var(--accent)" : "var(--shadow-sm)",
                          }}
                        >
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <span className="truncate flex-1 text-sm font-semibold" style={{ color: selectedNoteIds.includes(n.id) ? "var(--accent)" : "var(--text-primary)" }}>
                              {n.title || "Untitled"}
                            </span>
                            <div className="w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors" 
                                 style={{ 
                                   borderColor: selectedNoteIds.includes(n.id) ? "var(--accent)" : "var(--border)",
                                   background: selectedNoteIds.includes(n.id) ? "var(--accent)" : "transparent"
                                 }}>
                              {selectedNoteIds.includes(n.id) && <Check size={10} strokeWidth={3} color="white" />}
                            </div>
                          </div>
                          <p className="text-xs line-clamp-2 leading-relaxed text-[var(--text-muted)]">
                            {n.content.replace(/[#*`_\]]/g, '').substring(0, 80)}...
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Step 2: Quiz Settings */}
              <div className="mb-12">
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex items-center justify-center w-6 h-6 rounded bg-[var(--text-primary)] text-[var(--bg-primary)] text-xs font-bold">2</div>
                  <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">Configure Quiz</h3>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                  {/* Left Column: Quiz Mode */}
                  <div className="flex flex-col gap-3">
                    <p className="section-header !mb-1">Quiz Mode</p>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: 'standard', label: 'Standard', desc: 'All types' },
                        { id: 'exam_sim', label: 'Exam Sim', desc: 'Timed, no hints' },
                        { id: 'weak_spots', label: 'Weak Spots', desc: 'Past mistakes' },
                        { id: 'daily_review', label: 'Daily', desc: 'Due today' }
                      ].map(mode => (
                        <button
                          key={mode.id}
                          onClick={() => setQuizMode(mode.id as any)}
                          className="px-4 py-2.5 rounded-lg border text-left flex-1 min-w-[140px] transition-all"
                          style={{
                            background: quizMode === mode.id ? "var(--bg-primary)" : "var(--bg-tertiary)",
                            borderColor: quizMode === mode.id ? "var(--text-primary)" : "var(--border)",
                            boxShadow: quizMode === mode.id ? "0 0 0 1px var(--text-primary)" : "none",
                          }}
                        >
                          <div className="text-[13px] font-semibold text-[var(--text-primary)] mb-0.5">{mode.label}</div>
                          <div className="text-[11px] text-[var(--text-muted)]">{mode.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Question Count */}
                  <div className="flex flex-col gap-3">
                    <span className="section-header !mb-1">Number of Questions</span>
                    <div className="flex flex-wrap gap-2">
                      {[5, 10, 15, 20].map((count) => (
                        <button
                          key={count}
                          onClick={() => { setIsCustomCount(false); setQuestionCount(count); }}
                          className="px-4 py-2.5 rounded-lg border text-center flex-1 transition-all"
                          style={{
                            background: !isCustomCount && questionCount === count ? "var(--bg-primary)" : "var(--bg-tertiary)",
                            borderColor: !isCustomCount && questionCount === count ? "var(--text-primary)" : "var(--border)",
                            boxShadow: !isCustomCount && questionCount === count ? "0 0 0 1px var(--text-primary)" : "none",
                          }}
                        >
                          <span className="text-[13px] font-semibold text-[var(--text-primary)]">{count}</span>
                        </button>
                      ))}
                      <button
                        onClick={() => setIsCustomCount(true)}
                        className="px-4 py-2.5 rounded-lg border text-center flex-1 transition-all"
                        style={{
                          background: isCustomCount ? "var(--bg-primary)" : "var(--bg-tertiary)",
                          borderColor: isCustomCount ? "var(--text-primary)" : "var(--border)",
                          boxShadow: isCustomCount ? "0 0 0 1px var(--text-primary)" : "none",
                        }}
                      >
                        <span className="text-[13px] font-semibold text-[var(--text-primary)]">Custom</span>
                      </button>
                    </div>

                    {isCustomCount && (
                      <input
                        type="number"
                        min="1"
                        pattern="\d*"
                        placeholder="Enter exact number of questions"
                        value={questionCount}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "");
                          setQuestionCount(val ? parseInt(val) : "");
                        }}
                        onKeyDown={(e) => {
                          if (["e", "E", "+", "-", "."].includes(e.key)) {
                            e.preventDefault();
                          }
                        }}
                        className="w-full focus-ring"
                        autoFocus
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-8 mb-4">
                <button
                  onClick={generateQuiz}
                  disabled={selectedNoteIds.length === 0 || loading}
                  className="btn-primary w-full py-4 text-[14px]"
                >
                  {loading ? <Loader2 size={18} strokeWidth={2} className="animate-spin" /> : <GraduationCap size={18} strokeWidth={2} />}
                  {loading ? "Generating Quiz..." : `Generate ${questionCount || 0} Questions`}
                </button>
              </div>
            </>
          )}

          {/* Questions */}
          {questions.length > 0 && (
            <div className="mt-6">
              {/* Top Title Only */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-8 pb-4 border-b" style={{ borderColor: 'var(--border)' }}>
                <h3 className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>
                  {activeQuiz ? (activeQuiz.title || "Active Quiz") : "Quiz Session"}
                </h3>
              </div>

              {/* Questions Gallery */}
              <div className="flex flex-col gap-10">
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
              </div>

              {/* Action Buttons Box (At the bottom) */}
              <div className="mt-12 flex flex-col sm:flex-row items-center gap-4 pt-6 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  onClick={submitQuiz}
                  disabled={loading}
                  className="btn-primary w-full sm:w-auto"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <Target size={16} strokeWidth={2.5} />}
                  Submit Quiz
                </button>
                
                {/* Save Option rendered unconditionally if there's an activeQuiz */}
                {activeQuiz && (
                  <button
                    onClick={!savedQuizzes.some(s => s.id === activeQuiz.id) ? handleSaveQuiz : undefined}
                    disabled={loading || savedQuizzes.some(s => s.id === activeQuiz.id)}
                    className="btn-secondary w-full sm:w-auto"
                  >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} strokeWidth={2} />}
                    {savedQuizzes.some(s => s.id === activeQuiz.id) ? "Saved" : "Save Quiz"}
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
                  className="btn-ghost text-[var(--error)] hover:bg-[var(--error-subtle)] hover:text-[var(--error)] w-full sm:w-auto sm:ml-auto"
                >
                  <RotateCcw size={16} strokeWidth={2} />
                  New Setup
                </button>
              </div>

              {quizAnalysis && (
                <>
                  <QuizAnalysisCard analysis={quizAnalysis} />
                  <button
                    onClick={async () => {
                      if (!activeQuiz) return;
                      try {
                        const { downloadAnki } = await import('@/lib/api');
                        await downloadAnki(activeQuiz.id);
                      } catch (err) {
                        console.error("Failed to export Anki deck:", err);
                      }
                    }}
                    style={{ display: 'inline-block', marginTop: 12, padding: '8px 16px', borderRadius: 6,
                             border: '1px solid var(--border)', background: 'var(--bg-tertiary)',
                             color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer' }}>
                    Export to Anki (.tsv)
                  </button>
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
                className="mx-1 px-3 py-1 rounded-md outline-none text-sm inline-block transition-colors focus:ring-2 focus:ring-[var(--accent)]"
                style={{ color: 'var(--text-primary)', background: 'var(--bg-tertiary)', border: '1px solid var(--border)' }} />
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
          className="w-full p-6 rounded-lg outline-none resize-y transition-colors focus:ring-2 focus:ring-[var(--accent)]"
          style={{ color: 'var(--text-primary)', fontSize: 14, background: "var(--bg-tertiary)", border: "1px solid var(--border)" }} />
      </div>
    );
  }
  return (
    <textarea
      value={userAnswer}
      onChange={e => setAnswer(e.target.value)}
      disabled={submitted}
      placeholder="Type your answer here..."
      className="w-full p-6 rounded-lg outline-none resize-y transition-colors focus:ring-2 focus:ring-[var(--accent)]"
      style={{
        background: "var(--bg-tertiary)",
        color: "var(--text-primary)",
        borderColor: "var(--border)",
        minHeight: 96,
      }}
    />
  );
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
      className="p-6 md:p-8 rounded-xl shadow-sm border mb-24 transition-all relative"
      style={{
        background: "var(--bg-secondary)",
        borderColor: question.revealed ? "var(--accent)" : "var(--border)",
      }}
    >
      {/* Metadata */}
      {question.bloomLevel && (
        <div className="text-xs font-bold uppercase tracking-widest mb-4 inline-block" style={{ color: "var(--text-muted)", letterSpacing: "0.1em" }}>
          {question.bloomLevel}
        </div>
      )}

      {/* Question number + text */}
      <div className="flex items-start gap-6 mb-6">
        <span
          className="flex-shrink-0 w-8 h-8 flex items-center justify-center text-sm font-bold rounded-full"
          style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}
        >
          {index + 1}
        </span>
        <div className="flex-1 mt-0.5">
          {question.type !== 'fill_blank' && (
            <div className="text-lg font-medium leading-relaxed" style={{ color: "var(--text-primary)" }}>
              <MarkdownRenderer content={question.text} />
            </div>
          )}
        </div>
      </div>

      {/* Type-specific answer input */}
      <div className="mb-6">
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
            placeholder="Type your answer here..."
            className="w-full p-6 rounded-lg outline-none resize-none transition-colors focus:ring-2 focus:ring-[var(--accent)]"
            style={{
              background: "var(--bg-tertiary)",
              color: "var(--text-primary)",
              borderColor: "var(--border)",
              minHeight: 96,
            }}
          />
        )}
      </div>

      {question.revealed && (
        <div
          className="mt-6 mb-4 px-5 py-4 text-sm leading-relaxed border-l-4"
          style={{ background: "var(--accent-subtle)", color: "var(--text-secondary)", borderRadius: "var(--radius)", borderColor: "var(--accent)" }}
        >
          <div className="font-semibold mb-1" style={{ color: "var(--text-primary)" }}>Correct Answer: <MarkdownRenderer content={question.answer} style={{ display: "inline-block" }} /></div>
          {question.explanation && <div className="text-sm mt-2 opacity-90"><MarkdownRenderer content={question.explanation} /></div>}
        </div>
      )}

      {/* Footer: Confidence selector & Reveal Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-6 mt-2 border-t" style={{ borderColor: "var(--border-subtle, var(--border))" }}>
        
        <div className="flex items-center gap-3">
          <div className="rounded-full px-4 py-2 inline-flex items-center gap-2" style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}>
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
                className="flex items-center justify-center p-1.5 rounded-full transition-transform hover:scale-110"
                style={{
                  cursor: "pointer",
                  fontSize: 16,
                  opacity: question.confidence >= level ? 1 : 0.4,
                  filter: question.confidence > 0 && question.confidence < level ? "grayscale(100%)" : "none",
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
          {question.confidence > 0 && (
            <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              {["", "Guessing", "Unsure", "Okay", "Confident", "Certain"][question.confidence]}
            </span>
          )}
        </div>

        {!question.revealed && (
          <button
            onClick={() => onUpdate({ revealed: true })}
            className="text-sm font-semibold transition-colors flex items-center gap-1.5 px-4 py-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: "var(--accent)" }}
          >
            Check Answer <ChevronRight size={14} strokeWidth={2} />
          </button>
        )}
      </div>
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
    <div className="flex flex-col gap-3">
      {options.map((opt, i) => {
        const isSelected = selectedOption === opt;
        const isCorrect = revealed && opt.toLowerCase() === correctAnswer.toLowerCase();
        const isWrong = revealed && isSelected && !isCorrect;

        return (
          <button
            key={i}
            onClick={() => !revealed && onChange(opt)}
            disabled={revealed}
            className={`selectable-option ${isSelected && !revealed ? "active" : ""} ${revealed ? "!cursor-default" : ""}`}
            style={{
              background: isCorrect ? "var(--success-subtle)" : isWrong ? "var(--error-subtle)" : undefined,
              borderColor: isCorrect ? "var(--success)" : isWrong ? "var(--error)" : undefined,
            }}
          >
            <span
              className="flex-shrink-0 w-6 h-6 flex items-center justify-center text-base font-bold rounded-full"
              style={{ background: isSelected ? "var(--accent)" : "var(--border)", color: isSelected ? "white" : "var(--text-muted)" }}
            >
              {String.fromCharCode(65 + i)}
            </span>
            <div className="flex-1 text-base"><MarkdownRenderer content={opt} /></div>
            {isCorrect && <Check size={16} strokeWidth={2} style={{ color: "var(--success)", flexShrink: 0 }} />}
            {isWrong && <X size={16} strokeWidth={2} style={{ color: "var(--error)", flexShrink: 0 }} />}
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
    <div className="flex gap-6">
      {["True", "False"].map((opt) => {
        const isSelected = selectedOption?.toLowerCase() === opt.toLowerCase();
        const isCorrect = isCorrectAnswer(opt);
        const isWrong = isWrongAnswer(opt);

        return (
          <button
            key={opt}
            onClick={() => !revealed && onChange(opt)}
            disabled={revealed}
            className={`selectable-option flex-1 justify-center ${isSelected && !revealed ? "active" : ""} ${revealed ? "!cursor-default" : ""}`}
            style={{
              background: isCorrect ? "var(--success-subtle)" : isWrong ? "var(--error-subtle)" : undefined,
              borderColor: isCorrect ? "var(--success)" : isWrong ? "var(--error)" : undefined,
            }}
          >
            {isCorrect && <Check size={16} strokeWidth={2} style={{ color: "var(--success)" }} />}
            {isWrong && <X size={16} strokeWidth={2} style={{ color: "var(--error)" }} />}
            <span className="font-semibold text-lg">{opt}</span>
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
    <div className="p-6 border rounded-lg" style={{ background: "var(--bg-secondary)", borderColor: "var(--border)" }}>
      <div className="flex items-center gap-3 mb-3">
        <div
          className="text-2xl font-bold"
          style={{ color: scoreColor }}
        >
          {analysis.score}%
        </div>
        <div>
          <p className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
            {analysis.correct}/{analysis.total} correct
          </p>
          <p className="text-base" style={{ color: "var(--text-secondary)" }}>
            Confidence alignment: {Math.round(analysis.confidence_alignment * 100)}%
          </p>
        </div>
      </div>

      {bloomEntries.length > 0 && (
        <div className="mt-3 space-y-1">
          <p className="text-micro font-display font-bold uppercase tracking-[0.08em] font-semibold mb-2" style={{ color: "var(--text-muted)" }}>
            Bloom&apos;s Breakdown
          </p>
          {bloomEntries.map(([label, value]) => (
            <div key={label} className="flex items-center gap-2 text-base">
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
          <p className="text-base font-semibold uppercase tracking-[0.08em] mb-2" style={{ color: "var(--text-muted)" }}>
            Weak Areas
          </p>
          <div className="space-y-2">
            {analysis.weak_areas.slice(0, 3).map((item) => (
              <div key={item.question_id} className="px-3 py-2 rounded text-base" style={{ background: "var(--bg-tertiary)", borderLeft: "2px solid var(--error)" }}>
                <p style={{ color: "var(--text-secondary)" }}>{item.question}</p>
                <p className="mt-0.5 font-medium" style={{ color: "var(--text-primary)" }}>
                  ✓ {item.correct_answer || item.explanation || "Review source note"}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="mt-3 text-base font-medium" style={{ color: "var(--accent)" }}>{analysis.recommended_action}</p>
    </div>
  );
}
