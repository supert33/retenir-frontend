"use client";

import { useState, useRef, useEffect } from "react";
import { useAppStore } from "@/lib/store";
import {
  ragQuery, getChatHistory, saveChatSession, deleteChatSession, soWhat,
  runAgentTask, planAgentTask, executeAgentTask, getAgentTasks, rerunAgentTask,
  getAgentMemory,
  type ChatSession, type AgentEvent, type AgentStep, type AgentArtifacts,
  type AgentTaskRecord, type AgentMemoryEntry,
} from "@/lib/api";
import {
  PanelRightClose, Send, Trash2, Bot, User, Loader2, Check,
  AlertCircle, Info, X, Clock, FileText, Link2, BrainCircuit,
  Sparkles, RotateCcw, BookOpen, HelpCircle, Mic2, Swords,
  History, ChevronLeft, Play, Target, Database, BarChart2,
  Zap, RefreshCw, ChevronDown, ChevronRight, Layers, Timer, Brain,
} from "lucide-react";
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import mermaid from 'mermaid';

mermaid.initialize({ startOnLoad: false, theme: 'dark' });

const MermaidChart = ({ chart }: { chart: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) {
      mermaid.render(`mermaid-${Math.random().toString(36).substring(7)}`, chart)
        .then(({ svg }) => {
          if (ref.current) ref.current.innerHTML = svg;
        }).catch(e => console.error(e));
    }
  }, [chart]);
  return <div ref={ref} className="my-4 overflow-x-auto flex justify-center" />;
};

// ─── Pipeline step icons ─────────────────────────────────────────────────────
const PIPELINE_ICONS: Record<string, typeof FileText> = {
  transcribe: Loader2, structure: FileText, quiz: BrainCircuit,
  link: Link2, schedule: Clock, default: Sparkles,
};

// ─── Agent tool icons + labels ───────────────────────────────────────────────
const TOOL_ICONS: Record<string, typeof FileText> = {
  retrieve_notes: FileText,
  rag_search: BrainCircuit,
  generate_quiz: HelpCircle,
  summarize_note: BookOpen,
  schedule_review: Clock,
  generate_study_plan: BarChart2,
  run_premortem: AlertCircle,
  so_what_chain: Zap,
  find_weak_topics: Target,
  update_agent_memory: Database,
};

const TOOL_LABELS: Record<string, string> = {
  retrieve_notes: "Searching notes",
  rag_search: "Answering from notes",
  generate_quiz: "Generating quiz",
  summarize_note: "Summarizing note",
  schedule_review: "Scheduling review",
  generate_study_plan: "Building study plan",
  run_premortem: "Pre-mortem analysis",
  so_what_chain: "\"So what?\" drill",
  find_weak_topics: "Finding weak topics",
  update_agent_memory: "Saving to memory",
};

const EXAMPLE_TASKS = [
  "Help me prepare for my calculus exam next week",
  "I just uploaded my biology lecture — quiz me on it",
  "Find my weakest topics and schedule review sessions",
  "Summarize my key notes and build a 5-day study plan",
];

// ─── Chat mode config ────────────────────────────────────────────────────────
type ChatMode = "standard" | "teach-back" | "socratic" | "debate";

const CHAT_MODES: Array<{
  id: ChatMode; label: string; icon: typeof BookOpen;
  description: string; systemPrefix: string;
}> = [
  { id: "standard", label: "Standard", icon: BookOpen,
    description: "Direct Q&A grounded in your notes", systemPrefix: "" },
  { id: "teach-back", label: "Teach Back", icon: Mic2,
    description: "Explain a concept — agent finds gaps in your understanding",
    systemPrefix: "The student is going to explain a concept to you. Listen carefully, then identify any gaps, misconceptions, or missing nuances in their explanation. Ask pointed follow-up questions about the weakest parts. Do not just affirm correct points — focus on what's missing or wrong. Start by asking them to explain the concept." },
  { id: "socratic", label: "Socratic", icon: HelpCircle,
    description: "Agent guides you to answers through questions only",
    systemPrefix: "You are a Socratic tutor. Never give direct answers. Only ask guiding questions that lead the student to discover the answer themselves. If they give an incomplete or wrong answer, ask another question that highlights the gap. Your entire response must consist only of questions." },
  { id: "debate", label: "Debate", icon: Swords,
    description: "Agent argues the opposing position",
    systemPrefix: "Play devil's advocate. Whatever position or claim the student states, challenge it with the strongest possible counter-argument. Present the opposing view with evidence and reasoning. Be intellectually rigorous, not just contrarian." },
];

// ─── Agent state machine ─────────────────────────────────────────────────────
type StepStatus = "pending" | "running" | "done" | "error";

interface AgentRunState {
  phase: "idle" | "preview" | "running" | "done" | "error";
  taskId: string;
  plan: AgentStep[];
  estimatedSeconds: number;
  stepStatuses: Record<number, StepStatus>;
  stepResults: Record<number, Record<string, unknown>>;
  parallelSteps: Set<number>;
  summary: string;
  reflection: string;
  elapsedSeconds: number;
  artifacts: AgentArtifacts;
  errorMsg: string;
}

const IDLE_AGENT: AgentRunState = {
  phase: "idle", taskId: "", plan: [], estimatedSeconds: 0,
  stepStatuses: {}, stepResults: {}, parallelSteps: new Set(),
  summary: "", reflection: "", elapsedSeconds: 0, artifacts: {}, errorMsg: "",
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function AgentPanel() {
  const toggleAgentPanel = useAppStore((s) => s.toggleAgentPanel);
  const agentMessages = useAppStore((s) => s.agentMessages);
  const dismissAgentMessage = useAppStore((s) => s.dismissAgentMessage);
  const chatMessages = useAppStore((s) => s.chatMessages);
  const addChatMessage = useAppStore((s) => s.addChatMessage);
  const clearChat = useAppStore((s) => s.clearChat);
  const pipelineSteps = useAppStore((s) => s.pipelineSteps);
  const pipelineOutputs = useAppStore((s) => s.pipelineOutputs);
  const setActiveView = useAppStore((s) => s.setActiveView);
  const setActiveNoteId = useAppStore((s) => s.setActiveNoteId);
  const pushAgentMessage = useAppStore((s) => s.pushAgentMessage);

  // ── Chat state ─────────────────────────────────────
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [chatMode, setChatMode] = useState<ChatMode>("standard");
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatSession[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [soWhatConcept, setSoWhatConcept] = useState("");
  const [soWhatChain, setSoWhatChain] = useState<string[]>([]);
  const [soWhatLoading, setSoWhatLoading] = useState(false);
  const sessionIdRef = useRef<string>(crypto.randomUUID());
  const chatEndRef = useRef<HTMLDivElement>(null);
  const modeMenuRef = useRef<HTMLDivElement>(null);

  // ── Tasks tab state ────────────────────────────────
  const [activeTab, setActiveTab] = useState<"chat" | "tasks">("chat");
  const [taskInput, setTaskInput] = useState("");
  const [agentRun, setAgentRun] = useState<AgentRunState>(IDLE_AGENT);
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set());
  const [showAgentHistory, setShowAgentHistory] = useState(false);
  const [agentHistory, setAgentHistory] = useState<AgentTaskRecord[]>([]);
  const [agentHistoryLoading, setAgentHistoryLoading] = useState(false);
  const [showMemory, setShowMemory] = useState(false);
  const [agentMemories, setAgentMemories] = useState<AgentMemoryEntry[]>([]);
  const [memoryLoading, setMemoryLoading] = useState(false);
  const tasksEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    if (agentRun.phase === "running" || agentRun.phase === "done") {
      tasksEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [agentRun]);

  useEffect(() => {
    if (!showModeMenu) return;
    const handleClick = (e: MouseEvent) => {
      if (modeMenuRef.current && !modeMenuRef.current.contains(e.target as Node)) {
        setShowModeMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showModeMenu]);

  // ── Chat handlers ──────────────────────────────────
  const loadHistory = async () => {
    setHistoryLoading(true);
    try { const res = await getChatHistory(); setChatHistory(res.sessions ?? []); } catch {}
    setHistoryLoading(false);
  };

  const handleShowHistory = () => { setShowHistory(true); void loadHistory(); };

  const handleRestoreSession = (session: ChatSession) => {
    clearChat();
    sessionIdRef.current = session.id;
    for (const m of session.messages) {
      addChatMessage({ id: m.id, role: m.role as "user" | "assistant", content: m.content, sources: m.sources, timestamp: m.timestamp });
    }
    setShowHistory(false);
  };

  const handleDeleteSession = async (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    try { await deleteChatSession(sessionId); setChatHistory((prev) => prev.filter((s) => s.id !== sessionId)); } catch {}
  };

  const handleClearChat = async () => {
    if (chatMessages.length > 0) {
      try {
        await saveChatSession(sessionIdRef.current,
          chatMessages.map((m) => ({ id: m.id, role: m.role, content: m.content, sources: m.sources ?? [], timestamp: m.timestamp })));
      } catch {}
    }
    clearChat();
    sessionIdRef.current = crypto.randomUUID();
  };

  const handleSend = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput("");
    const mode = CHAT_MODES.find((m) => m.id === chatMode)!;
    const queryWithMode = mode.systemPrefix ? `[SYSTEM: ${mode.systemPrefix}]\n\nUser: ${q}` : q;
    void queryWithMode;
    addChatMessage({ id: crypto.randomUUID(), role: "user", content: q, timestamp: new Date().toISOString() });
    setLoading(true);
    try {
      const res = await ragQuery(q);
      addChatMessage({ id: crypto.randomUUID(), role: "assistant", content: res.answer, sources: res.sources || [], timestamp: new Date().toISOString() });
    } catch (e: unknown) {
      const is402 = (e as { status?: number })?.status === 402;
      const msg = is402 ? "This feature requires a subscription. Go to **Settings → Billing** to upgrade." : e instanceof Error ? e.message : "Failed to get response";
      addChatMessage({ id: crypto.randomUUID(), role: "assistant", content: is402 ? `⚡ ${msg}` : `Error: ${msg}`, timestamp: new Date().toISOString() });
    }
    setLoading(false);
  };

  const handleRetryPipeline = () => {
    pushAgentMessage({ id: crypto.randomUUID(), type: "info", text: "To retry: open the note and click 'Study Pack'", timestamp: new Date().toISOString() });
    setActiveView("editor");
  };

  const handleRunSoWhat = async () => {
    const concept = soWhatConcept.trim();
    if (!concept || soWhatLoading) return;
    setSoWhatLoading(true);
    try {
      const result = await soWhat(concept, soWhatChain);
      if (result.so_what) {
        setSoWhatChain((prev) => [...prev, result.so_what]);
      }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "So-What drill failed";
      pushAgentMessage({ id: crypto.randomUUID(), type: "error", text: message, timestamp: new Date().toISOString() });
    }
    setSoWhatLoading(false);
  };

  // ── Agent task handlers ────────────────────────────
  // Phase 1: plan (non-streaming JSON)
  const handlePlanTask = async () => {
    const task = taskInput.trim();
    if (!task || agentRun.phase === "running" || agentRun.phase === "preview") return;
    setAgentRun({ ...IDLE_AGENT, phase: "running", errorMsg: "" });
    try {
      const res = await planAgentTask(task);
      setAgentRun({
        ...IDLE_AGENT, phase: "preview",
        taskId: res.task_id, plan: res.steps, estimatedSeconds: res.estimated_seconds,
      });
    } catch (e: unknown) {
      setAgentRun({ ...IDLE_AGENT, phase: "error", errorMsg: e instanceof Error ? e.message : "Failed to plan" });
    }
  };

  // Phase 2: execute (SSE streaming)
  const handleExecuteTask = async (planOverride?: AgentStep[]) => {
    if (!agentRun.taskId) return;
    const taskId = agentRun.taskId;
    const currentPlan = planOverride ?? agentRun.plan;
    const statuses: Record<number, StepStatus> = Object.fromEntries(currentPlan.map((s) => [s.step, "pending" as StepStatus]));
    const results: Record<number, Record<string, unknown>> = {};
    const parallelSet = new Set<number>();

    setAgentRun((prev) => ({
      ...prev, phase: "running", plan: currentPlan,
      stepStatuses: { ...statuses }, stepResults: {},
      summary: "", reflection: "", artifacts: {}, errorMsg: "",
      parallelSteps: new Set(),
    }));
    setExpandedSteps(new Set());

    try {
      for await (const event of executeAgentTask(taskId, planOverride)) {
        if (event.type === "wave_start" && event.parallel) {
          (event.step_indices ?? []).forEach((i) => parallelSet.add(i));
          setAgentRun((prev) => ({ ...prev, parallelSteps: new Set(parallelSet) }));
        } else if (event.type === "step_start") {
          statuses[event.step!] = "running";
          setAgentRun((prev) => ({ ...prev, stepStatuses: { ...statuses } }));
        } else if (event.type === "step_result") {
          statuses[event.step!] = "done";
          results[event.step!] = (event.result || {}) as Record<string, unknown>;
          setAgentRun((prev) => ({ ...prev, stepStatuses: { ...statuses }, stepResults: { ...results } }));
        } else if (event.type === "step_error") {
          statuses[event.step!] = "error";
          setAgentRun((prev) => ({ ...prev, stepStatuses: { ...statuses } }));
        } else if (event.type === "complete") {
          setAgentRun((prev) => ({
            ...prev, phase: "done",
            stepStatuses: { ...statuses }, stepResults: { ...results },
            summary: event.summary || "", reflection: event.reflection || "",
            artifacts: event.artifacts || {}, elapsedSeconds: event.elapsed_seconds ?? 0,
          }));
        } else if (event.type === "error") {
          setAgentRun((prev) => ({ ...prev, phase: "error", errorMsg: event.message || "Unknown error" }));
        }
      }
    } catch (e: unknown) {
      setAgentRun((prev) => ({ ...prev, phase: "error", errorMsg: e instanceof Error ? e.message : "Failed to run agent" }));
    }
  };

  const handleRemoveStep = (stepNum: number) =>
    setAgentRun((prev) => ({ ...prev, plan: prev.plan.filter((s) => s.step !== stepNum) }));

  // Agent history
  const loadAgentHistory = async () => {
    setAgentHistoryLoading(true);
    try { const res = await getAgentTasks(); setAgentHistory(res.tasks ?? []); } catch {}
    setAgentHistoryLoading(false);
  };
  const handleShowAgentHistory = () => { setShowAgentHistory(true); void loadAgentHistory(); };

  // Agent memory
  const loadMemory = async () => {
    setMemoryLoading(true);
    try { const res = await getAgentMemory(); setAgentMemories(res.memories ?? []); } catch {}
    setMemoryLoading(false);
  };
  const handleShowMemory = () => { setShowMemory(true); void loadMemory(); };
  const handleRerunAgent = async (taskId: string) => {
    setShowAgentHistory(false);
    setAgentRun({ ...IDLE_AGENT, phase: "running", errorMsg: "" });
    try {
      const res = await rerunAgentTask(taskId);
      setAgentRun({ ...IDLE_AGENT, phase: "preview", taskId: res.task_id, plan: res.steps, estimatedSeconds: res.estimated_seconds });
    } catch (e: unknown) {
      setAgentRun({ ...IDLE_AGENT, phase: "error", errorMsg: e instanceof Error ? e.message : "Rerun failed" });
    }
  };

  const toggleStep = (n: number) =>
    setExpandedSteps((prev) => { const s = new Set(prev); s.has(n) ? s.delete(n) : s.add(n); return s; });

  // ── Misc ───────────────────────────────────────────
  const isActive = pipelineSteps.some((s) => s.status === "running");
  const hasErrors = pipelineSteps.some((s) => s.status === "error");
  const currentMode = CHAT_MODES.find((m) => m.id === chatMode)!;
  const ModeIcon = currentMode.icon;

  return (
    <div className="h-full flex flex-col relative" style={{ background: "var(--bg-secondary)", borderLeft: "1px solid var(--border)" }}>

      {/* ── Header ─────────────────────────────────────── */}
      <div className="flex items-center justify-between px-3 h-12 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
        {/* Tab switcher */}
        <div className="flex items-center gap-1">
          {(["chat", "tasks"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="px-3 py-2 rounded-md text-[13px] font-bold tracking-tight transition-colors"
              style={{
                background: activeTab === tab ? "var(--accent-subtle)" : "transparent",
                color: activeTab === tab ? "var(--accent)" : "var(--text-muted)",
              }}
            >
              {tab === "chat" ? "Chat" : "Tasks"}
              {tab === "tasks" && agentRun.phase === "running" && (
                <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              )}
            </button>
          ))}
          {activeTab === "chat" && (
            <span
              className={`w-2 h-2 rounded-full ml-1 ${isActive ? "animate-pulse" : ""}`}
              style={{ background: isActive ? "var(--success)" : hasErrors ? "var(--error)" : "var(--text-muted)" }}
            />
          )}
        </div>
        <div className="flex items-center gap-1">
          {activeTab === "chat" && (
            <button onClick={handleShowHistory} title="Chat history"
              className="p-1.5 rounded-md hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] transition-colors">
              <History size={16} strokeWidth={2} />
            </button>
          )}
          {activeTab === "tasks" && (agentRun.phase === "idle" || agentRun.phase === "done" || agentRun.phase === "error") && (
            <button onClick={handleShowAgentHistory} title="Task history"
              className="p-1.5 rounded-md hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] transition-colors">
              <History size={16} strokeWidth={2} />
            </button>
          )}
          {activeTab === "tasks" && (
            <button onClick={handleShowMemory} title="Agent memory"
              className="p-1.5 rounded-md hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] transition-colors">
              <Brain size={16} strokeWidth={2} />
            </button>
          )}
          <button onClick={toggleAgentPanel} title="Close Agent Panel" 
            className="p-1.5 rounded-md hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] transition-colors">
            <PanelRightClose size={16} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* ── History Panel (overlay, chat only) ─────────── */}
      {showHistory && activeTab === "chat" && (
        <div className="absolute inset-0 z-10 flex flex-col" style={{ background: "var(--bg-secondary)" }}>
          <div className="flex items-center gap-2 px-3 h-12 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
            <button onClick={() => setShowHistory(false)} className="p-1 rounded hover:bg-[var(--bg-tertiary)]"
              style={{ color: "var(--text-muted)" }}>
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>
            <span className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>Recent chats</span>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
            {historyLoading && <div className="flex justify-center py-8"><Loader2 size={18} className="animate-spin" style={{ color: "var(--text-muted)" }} /></div>}
            {!historyLoading && chatHistory.length === 0 && <p className="text-center py-8 text-base" style={{ color: "var(--text-muted)" }}>No saved chats yet</p>}
            {!historyLoading && chatHistory.map((session) => (
              <button key={session.id} onClick={() => handleRestoreSession(session)}
                className="w-full text-left px-4 py-4 rounded group"
                style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--border-accent)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; }}>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-base font-medium leading-snug flex-1" style={{ color: "var(--text-primary)" }}>{session.title || "Untitled chat"}</span>
                  <button onClick={(e) => void handleDeleteSession(e, session.id)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded flex-shrink-0" style={{ color: "var(--text-muted)" }}>
                    <X size={11} strokeWidth={1.5} />
                  </button>
                </div>
                <p className="text-micro font-display font-bold mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {session.messages.length} messages · {new Date(session.updated_at).toLocaleDateString()}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Agent Memory Viewer (overlay, tasks tab) ──── */}
      {showMemory && activeTab === "tasks" && (
        <div className="absolute inset-0 z-10 flex flex-col" style={{ background: "var(--bg-secondary)" }}>
          <div className="flex items-center gap-2 px-3 h-12 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
            <button onClick={() => setShowMemory(false)} className="p-1 rounded hover:bg-[var(--bg-tertiary)]"
              style={{ color: "var(--text-muted)" }}>
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>
            <Brain size={14} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
            <span className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>Agent memory</span>
            <span className="text-micro font-display font-bold ml-auto" style={{ color: "var(--text-muted)" }}>
              What the agent remembers about you
            </span>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
            {memoryLoading && <div className="flex justify-center py-8"><Loader2 size={18} className="animate-spin" style={{ color: "var(--text-muted)" }} /></div>}
            {!memoryLoading && agentMemories.length === 0 && (
              <div className="py-8 text-center space-y-2">
                <Brain size={24} className="mx-auto" style={{ color: "var(--text-muted)" }} />
                <p className="text-base" style={{ color: "var(--text-muted)" }}>No memories yet</p>
                <p className="text-base" style={{ color: "var(--text-muted)" }}>
                  Run agent tasks — it will remember weak topics, exams, and preferences automatically.
                </p>
              </div>
            )}
            {!memoryLoading && agentMemories.map((m) => {
              const typeColors: Record<string, string> = {
                weak_topic: "var(--error)",
                exam: "var(--warning)",
                preference: "var(--accent)",
                achievement: "var(--success)",
              };
              const color = typeColors[m.memory_type] || "var(--text-secondary)";
              return (
                <div key={m.id} className="px-4 py-4 rounded" style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-micro font-display font-bold font-semibold uppercase tracking-wider px-2 py-1 rounded"
                      style={{ background: "var(--bg-hover)", color }}>
                      {m.memory_type.replace("_", " ")}
                    </span>
                    {m.subject && (
                      <span className="text-micro font-display font-bold" style={{ color: "var(--text-muted)" }}>{m.subject}</span>
                    )}
                    <span className="text-micro font-display font-bold ml-auto" style={{ color: "var(--text-muted)" }}>
                      {new Date(m.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-base leading-snug" style={{ color: "var(--text-primary)" }}>{m.content}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Agent History Panel (overlay, tasks only) ──── */}
      {showAgentHistory && activeTab === "tasks" && (
        <div className="absolute inset-0 z-10 flex flex-col" style={{ background: "var(--bg-secondary)" }}>
          <div className="flex items-center gap-2 px-3 h-12 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
            <button onClick={() => setShowAgentHistory(false)} className="p-1 rounded hover:bg-[var(--bg-tertiary)]"
              style={{ color: "var(--text-muted)" }}>
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>
            <span className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>Past tasks</span>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
            {agentHistoryLoading && <div className="flex justify-center py-8"><Loader2 size={18} className="animate-spin" style={{ color: "var(--text-muted)" }} /></div>}
            {!agentHistoryLoading && agentHistory.length === 0 && <p className="text-center py-8 text-base" style={{ color: "var(--text-muted)" }}>No completed tasks yet</p>}
            {!agentHistoryLoading && agentHistory.map((t) => (
              <div key={t.id} className="px-4 py-4 rounded" style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-base font-medium leading-snug flex-1" style={{ color: "var(--text-primary)" }}>{t.goal}</span>
                  <span className="text-micro font-display font-bold px-2 py-1 rounded flex-shrink-0" style={{
                    background: t.status === "completed" ? "var(--success-subtle)" : t.status === "failed" ? "var(--error-subtle)" : "var(--bg-hover)",
                    color: t.status === "completed" ? "var(--success)" : t.status === "failed" ? "var(--error)" : "var(--text-muted)",
                  }}>{t.status}</span>
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <p className="text-micro font-display font-bold" style={{ color: "var(--text-muted)" }}>
                    {(t.plan ?? []).length} steps · {new Date(t.created_at).toLocaleDateString()}
                  </p>
                  <button onClick={() => void handleRerunAgent(t.id)}
                    className="flex items-center gap-1 text-micro font-display font-bold px-2 py-0.5 rounded"
                    style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}>
                    <RefreshCw size={9} strokeWidth={1.5} /> Rerun
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {pipelineSteps.length > 0 && (
        <div className="px-4 py-4 space-y-2" style={{ borderBottom: "1px solid var(--border)" }}>
          <p className="text-base font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text-muted)" }}>Pipeline</p>
          {pipelineSteps.map((step, i) => {
            const StepIcon = PIPELINE_ICONS[step.icon] || PIPELINE_ICONS.default;
            return (
              <div key={step.id} className="flex items-center gap-3 px-3 py-2 rounded"
                style={{ background: step.status === "running" ? "var(--accent-subtle)" : "var(--bg-tertiary)", animationDelay: `${i * 80}ms` }}>
                {step.status === "done" ? <Check size={14} strokeWidth={2} style={{ color: "var(--success)" }} />
                  : step.status === "running" ? <Loader2 size={14} strokeWidth={1.5} className="animate-spin" style={{ color: "var(--accent)" }} />
                  : step.status === "error" ? <AlertCircle size={14} strokeWidth={1.5} style={{ color: "var(--error)" }} />
                  : <StepIcon size={14} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />}
                <span className="text-base flex-1" style={{
                  color: step.status === "done" ? "var(--text-secondary)" : step.status === "running" ? "var(--accent)" : step.status === "error" ? "var(--error)" : "var(--text-muted)",
                }}>{step.label}</span>
                {step.status === "running" && <div className="w-12 h-1 rounded-full overflow-hidden shimmer" />}
                {step.status === "error" && (
                  <button onClick={handleRetryPipeline} className="flex items-center gap-1 text-micro font-display font-bold px-2 py-1 rounded"
                    style={{ background: "var(--error-subtle)", color: "var(--error)" }} title="Retry">
                    <RotateCcw size={10} strokeWidth={1.5} /> Retry
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Agent Status Messages (always visible) ──────── */}
      {agentMessages.length > 0 && (
        <div className="px-4 py-4 space-y-2" style={{ borderBottom: "1px solid var(--border)" }}>
          {agentMessages.slice(0, 4).map((msg) => (
            <div key={msg.id} className="flex items-start gap-2 px-3 py-2 rounded text-base"
              style={{
                background: msg.type === "success" ? "var(--success-subtle)" : msg.type === "warning" ? "var(--warning-subtle)" : msg.type === "error" ? "var(--error-subtle)" : "var(--bg-tertiary)",
              }}>
              {msg.type === "success" && <Check size={12} className="mt-0.5 flex-shrink-0" style={{ color: "var(--success)" }} />}
              {(msg.type === "warning" || msg.type === "error") && <AlertCircle size={12} className="mt-0.5 flex-shrink-0" style={{ color: msg.type === "warning" ? "var(--warning)" : "var(--error)" }} />}
              {(msg.type === "info" || msg.type === "progress") && <Info size={12} className="mt-0.5 flex-shrink-0" style={{ color: "var(--secondary)" }} />}
              <span className="flex-1" style={{ color: "var(--text-secondary)" }}>{msg.text}</span>
              {msg.action && (
                <button onClick={msg.action.onClick} className="flex-shrink-0 text-micro font-display font-bold font-medium px-2 py-0.5 rounded ml-1"
                  style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}>{msg.action.label}</button>
              )}
              {msg.dismissable !== false && (
                <button onClick={() => dismissAgentMessage(msg.id)} className="p-0.5 flex-shrink-0 hover:opacity-70" style={{ color: "var(--text-muted)" }}>
                  <X size={10} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Pipeline Outputs (always visible) ───────────── */}
      {pipelineOutputs.length > 0 && (
        <div className="px-4 py-4 space-y-2" style={{ borderBottom: "1px solid var(--border)" }}>
          <p className="text-base font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Outputs</p>
          {pipelineOutputs.slice(0, 4).map((card) => (
            <button key={card.id}
              onClick={() => { if (card.targetId && card.targetView === "editor") setActiveNoteId(card.targetId); if (card.targetView) setActiveView(card.targetView); }}
              className="w-full text-left px-4 py-4 rounded transition-colors"
              style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}>
              <div className="flex items-center justify-between gap-3">
                <span className="text-base font-medium" style={{ color: "var(--text-primary)" }}>{card.title}</span>
                <span className="text-micro font-display font-bold uppercase tracking-[0.08em]" style={{ color: "var(--accent)" }}>{card.kind}</span>
              </div>
              <p className="text-base mt-1" style={{ color: "var(--text-secondary)" }}>{card.description}</p>
            </button>
          ))}
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          CHAT TAB
      ══════════════════════════════════════════════════ */}
      {activeTab === "chat" && (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            <div className="surface-card p-4">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div>
                  <p className="text-[13px] font-bold tracking-tight text-[var(--text-primary)]">So-What Drill</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Push a concept through up to 5 layers of implication.</p>
                </div>
                {soWhatChain.length > 0 && (
                  <button onClick={() => { setSoWhatChain([]); setSoWhatConcept(""); }} 
                    className="btn-ghost py-1 px-2 text-[11px]">
                    Reset
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-2 mb-3">
                <input
                  type="text"
                  value={soWhatConcept}
                  onChange={(e) => setSoWhatConcept(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void handleRunSoWhat()}
                  placeholder="Enter a concept to unpack..."
                  className="w-full focus-ring text-[13px]"
                />
                <button
                  onClick={() => void handleRunSoWhat()}
                  disabled={!soWhatConcept.trim() || soWhatLoading || soWhatChain.length >= 5}
                  className="btn-primary w-full text-[13px]"
                >
                  {soWhatLoading ? "Thinking..." : soWhatChain.length === 0 ? "Start" : "Go Deeper"}
                </button>
              </div>
              {soWhatChain.length > 0 && (
                <div className="space-y-2">
                  {soWhatChain.map((item, index) => (
                    <div key={`${index}-${item}`} className="p-3 rounded-lg text-[13px] surface-card"
                      style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)" }}>
                      <span className="text-[var(--accent)] font-bold mr-1">Level {index + 1}</span> {item}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {chatMessages.length === 0 && pipelineSteps.length === 0 && agentMessages.length === 0 && (
              <div className="text-center py-12">
                <div className="w-10 h-10 rounded-full mx-auto mb-3 flex items-center justify-center bg-[var(--bg-tertiary)]">
                  <Bot size={18} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                </div>
                <p className="text-[14px] font-bold text-[var(--text-secondary)] mb-1">Ready</p>
                <p className="text-[13px] text-[var(--text-muted)]">
                  Ask anything about your notes.<br />Grounded in your vault via RAG.
                </p>
                <p className="text-[11px] font-medium tracking-wide mt-3 text-[var(--text-muted)]">
                  Switch to <strong>Tasks</strong> tab for multi-step agent workflows.
                </p>
              </div>
            )}
            {chatMessages.map((msg) => (
              <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
                {msg.role === "assistant" && (
                  <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 bg-[var(--accent-subtle)] text-[var(--accent)] border border-[var(--border-accent)]">
                    <Bot size={13} strokeWidth={1.5} />
                  </div>
                )}
                <div className={`max-w-[85%] px-4 py-3 rounded-2xl text-[13px] leading-relaxed prose prose-sm dark:prose-invert ${msg.role === "user" ? "bg-[var(--accent)] text-white shadow-md rounded-br-sm" : "surface-card rounded-bl-sm"}`}
                  style={{ overflowWrap: "break-word" }}>
                  <ReactMarkdown
                    remarkPlugins={[remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                    components={{
                      code({ node, inline, className, children, ...props }: any) {
                        const match = /language-(\w+)/.exec(className || '');
                        if (!inline && match && match[1] === 'mermaid') {
                          return <MermaidChart chart={String(children).replace(/\n$/, '')} />;
                        }
                        return <code className={className} {...props}>{children}</code>;
                      }
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border)]">
                      {msg.sources.map((src: any, i: number) => (
                        <span key={i} className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--bg-hover)] text-[var(--text-muted)] border border-[var(--border)] cursor-default" title={src.excerpt || ""}>
                          📄 {src.note_title || "Note"}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 bg-[var(--accent-subtle)] text-[var(--accent)] border border-[var(--border-accent)]">
                  <Loader2 size={13} className="animate-spin" />
                </div>
                <div className="px-4 py-3 rounded-2xl surface-card text-[13px] text-[var(--text-muted)] rounded-bl-sm flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-[var(--text-muted)] animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-1 rounded-full bg-[var(--text-muted)] animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1 h-1 rounded-full bg-[var(--text-muted)] animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="px-3 pb-3 pt-2 flex-shrink-0" style={{ borderTop: "1px solid var(--border)" }}>
            <div ref={modeMenuRef} className="relative mb-2">
              <button onClick={() => setShowModeMenu((v) => !v)}
                className="flex items-center gap-2 text-base px-3 py-1.5 rounded transition-colors premium-hover"
                style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}>
                <ModeIcon size={11} strokeWidth={1.5} />
                {currentMode.label}
                <span className="text-[9px]" style={{ color: "var(--text-muted)" }}>▾</span>
              </button>
              {showModeMenu && (
                <div className="absolute bottom-full mb-1 left-0 z-50 overflow-hidden"
                  style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-accent)", borderRadius: "var(--radius)", minWidth: 200 }}>
                  {CHAT_MODES.map((mode) => {
                    const Icon = mode.icon;
                    return (
                      <button key={mode.id} onClick={() => { setChatMode(mode.id); setShowModeMenu(false); }}
                        className="w-full flex items-start gap-2 px-3 py-2.5 text-left"
                        style={{ background: chatMode === mode.id ? "var(--accent-subtle)" : "transparent", borderLeft: chatMode === mode.id ? "2px solid var(--accent)" : "2px solid transparent" }}
                        onMouseEnter={(e) => { if (chatMode !== mode.id) e.currentTarget.style.background = "var(--bg-tertiary)"; }}
                        onMouseLeave={(e) => { if (chatMode !== mode.id) e.currentTarget.style.background = "transparent"; }}>
                        <Icon size={13} strokeWidth={1.5} className="mt-0.5 flex-shrink-0" style={{ color: chatMode === mode.id ? "var(--accent)" : "var(--text-muted)" }} />
                        <div>
                          <p className="text-base font-medium" style={{ color: "var(--text-primary)" }}>{mode.label}</p>
                          <p className="text-micro font-display font-bold" style={{ color: "var(--text-muted)" }}>{mode.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {chatMessages.length > 0 && (
              <button onClick={() => void handleClearChat()} title="Clear Chat History" className="flex items-center gap-1 text-base mb-2 px-2 py-0.5 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
                <Trash2 size={10} /> Clear
              </button>
            )}
            <div className="flex gap-2">
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void handleSend()}
                placeholder={chatMode === "teach-back" ? "Explain a concept..." : chatMode === "socratic" ? "What would you like to understand?" : "Ask about your notes..."}
                className="focus-ring flex-1 text-[13px]"
              />
              <button onClick={() => void handleSend()} disabled={loading} title="Send Message"
                className="btn-primary"
                style={{ opacity: loading ? 0.5 : 1 }}>
                <Send size={16} strokeWidth={2} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* ══════════════════════════════════════════════════
          TASKS TAB (Planner + Tool Loop)
      ══════════════════════════════════════════════════ */}
      {activeTab === "tasks" && (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-4">

            {/* ── Idle: empty state ─── */}
            {agentRun.phase === "idle" && (
              <div className="py-6 space-y-4">
                <div className="text-center">
                  <div className="w-10 h-10 rounded-full mx-auto mb-3 flex items-center justify-center" style={{ background: "var(--accent-subtle)" }}>
                    <Sparkles size={18} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                  </div>
                  <p className="text-base font-semibold mb-1" style={{ color: "var(--text-primary)" }}>Retenis for studying</p>
                  <p className="text-base" style={{ color: "var(--text-muted)" }}>
                    Describe a study goal. The agent plans and<br />executes across all your tools automatically.
                  </p>
                </div>
                <div className="my-4 border-t border-[var(--border)]" />
                <div className="flex flex-col gap-3 mt-6">
                  <p className="micro-label mb-3">Examples</p>
                  {EXAMPLE_TASKS.map((t) => (
                    <button key={t} onClick={() => setTaskInput(t)}
                      className="selectable-option text-base"
                    >
                      &quot;{t}&quot;
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Error state ─── */}
            {agentRun.phase === "error" && (
              <div className="py-6 text-center space-y-3">
                <AlertCircle size={28} className="mx-auto" style={{ color: "var(--error)" }} />
                <p className="text-base font-medium" style={{ color: "var(--error)" }}>Agent failed</p>
                <p className="text-base" style={{ color: "var(--text-muted)" }}>{agentRun.errorMsg}</p>
                <button onClick={() => setAgentRun(IDLE_AGENT)}
                  className="flex items-center gap-2 mx-auto text-base px-3 py-1.5 rounded"
                  style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-secondary)" }}>
                  <RefreshCw size={11} strokeWidth={1.5} /> Try again
                </button>
              </div>
            )}

            {/* ── Planning spinner (brief) ─── */}
            {agentRun.phase === "running" && agentRun.plan.length === 0 && (
              <div className="py-8 flex flex-col items-center gap-3">
                <Loader2 size={22} className="animate-spin" style={{ color: "var(--accent)" }} />
                <p className="text-base" style={{ color: "var(--text-muted)" }}>Planning…</p>
              </div>
            )}

            {/* ── Preview phase: show plan before execution ─── */}
            {agentRun.phase === "preview" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-base font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Proposed plan</p>
                  <span className="flex items-center gap-1 text-micro font-display font-bold" style={{ color: "var(--text-muted)" }}>
                    <Timer size={10} strokeWidth={1.5} />
                    ~{agentRun.estimatedSeconds}s · {agentRun.plan.length} tools
                  </span>
                </div>
                <div className="space-y-1">
                  {agentRun.plan.map((step) => (
                    <div key={step.step} className="flex items-start gap-2 px-3 py-2 rounded group"
                      style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}>
                      <span className="w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center text-[9px] font-bold mt-0.5"
                        style={{ background: "var(--bg-hover)", color: "var(--text-muted)" }}>{step.step}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-base font-medium" style={{ color: "var(--text-primary)" }}>{TOOL_LABELS[step.tool] || step.tool}</p>
                        {step.reason && <p className="text-micro font-display font-bold mt-0.5" style={{ color: "var(--text-muted)" }}>{step.reason}</p>}
                      </div>
                      <button onClick={() => handleRemoveStep(step.step)}
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded flex-shrink-0 mt-0.5 transition-opacity"
                        style={{ color: "var(--text-muted)" }} title="Remove step">
                        <X size={11} strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => void handleExecuteTask()}
                    disabled={agentRun.plan.length === 0}
                    className="flex-1 flex items-center justify-center gap-2 py-2 rounded text-base font-medium"
                    style={{ background: agentRun.plan.length > 0 ? "var(--accent)" : "var(--bg-tertiary)", color: agentRun.plan.length > 0 ? "white" : "var(--text-muted)", borderRadius: "var(--radius)" }}>
                    <Play size={13} strokeWidth={2} /> Run Plan
                  </button>
                  <button onClick={() => setAgentRun(IDLE_AGENT)}
                    className="px-3 py-2 rounded text-base"
                    style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-secondary)" }}>
                    Reset
                  </button>
                </div>
              </div>
            )}

            {/* ── Running / Done: plan + steps ─── */}
            {(agentRun.phase === "running" || agentRun.phase === "done") && agentRun.plan.length > 0 && (
              <div className="space-y-2">
                {/* Plan header */}
                <div className="flex items-center justify-between mb-1">
                  <p className="text-base font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                    {agentRun.phase === "running" ? "Running plan…" : "Completed"}
                  </p>
                  <div className="flex items-center gap-2">
                    {agentRun.phase === "done" && agentRun.elapsedSeconds > 0 && (
                      <span className="flex items-center gap-1 text-micro font-display font-bold" style={{ color: "var(--text-muted)" }}>
                        <Timer size={10} strokeWidth={1.5} />{agentRun.elapsedSeconds.toFixed(1)}s
                      </span>
                    )}
                    {agentRun.phase === "running" && <Loader2 size={12} className="animate-spin" style={{ color: "var(--accent)" }} />}
                    {agentRun.phase === "done" && <Check size={12} strokeWidth={2} style={{ color: "var(--success)" }} />}
                  </div>
                </div>

                {/* Step rows */}
                {agentRun.plan.map((step) => {
                  const status = agentRun.stepStatuses[step.step] || "pending";
                  const result = agentRun.stepResults[step.step];
                  const ToolIcon = TOOL_ICONS[step.tool] || Sparkles;
                  const isExpanded = expandedSteps.has(step.step);
                  const hasResult = !!result;
                  const isParallel = agentRun.parallelSteps.has(step.step);

                  return (
                    <div key={step.step} className="rounded overflow-hidden" style={{ border: `1px solid ${status === "running" ? "var(--accent)" : status === "error" ? "var(--error)" : "var(--border)"}`, background: status === "running" ? "var(--accent-subtle)" : "var(--bg-tertiary)" }}>
                      <button className="w-full flex items-center gap-2 px-3 py-2" onClick={() => hasResult && toggleStep(step.step)} style={{ cursor: hasResult ? "pointer" : "default" }}>
                        <span className="w-4 h-4 flex-shrink-0 flex items-center justify-center rounded-full text-[9px] font-bold"
                          style={{ background: status === "done" ? "var(--success)" : status === "running" ? "var(--accent)" : status === "error" ? "var(--error)" : "var(--bg-hover)", color: status === "pending" ? "var(--text-muted)" : "white" }}>
                          {status === "done" ? <Check size={9} strokeWidth={3} /> : status === "running" ? <Loader2 size={9} className="animate-spin" /> : status === "error" ? <X size={9} /> : step.step}
                        </span>
                        <ToolIcon size={12} strokeWidth={1.5} style={{ color: status === "running" ? "var(--accent)" : status === "done" ? "var(--text-secondary)" : "var(--text-muted)" }} />
                        <span className="flex-1 text-base text-left" style={{ color: status === "running" ? "var(--accent)" : status === "done" ? "var(--text-primary)" : status === "error" ? "var(--error)" : "var(--text-muted)" }}>
                          {TOOL_LABELS[step.tool] || step.tool}
                        </span>
                        {isParallel && (
                          <span className="flex items-center gap-0.5 text-[9px] px-2 py-1 rounded flex-shrink-0"
                            style={{ background: "var(--bg-hover)", color: "var(--text-muted)" }}>
                            <Layers size={9} strokeWidth={1.5} /> parallel
                          </span>
                        )}
                        {hasResult && (
                          isExpanded ? <ChevronDown size={11} style={{ color: "var(--text-muted)" }} /> : <ChevronRight size={11} style={{ color: "var(--text-muted)" }} />
                        )}
                      </button>
                      {/* Step reason */}
                      {step.reason && (
                        <p className="px-3 pb-1.5 text-micro font-display font-bold" style={{ color: "var(--text-muted)" }}>{step.reason}</p>
                      )}
                      {/* Expanded result */}
                      {isExpanded && result && (
                        <div className="px-3 pb-2.5 pt-1 space-y-1 border-t" style={{ borderColor: "var(--border)" }}>
                          <StepResultView tool={step.tool} result={result} />
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Summary + reflection + artifacts */}
                {agentRun.phase === "done" && (
                  <div className="space-y-2 pt-1">
                    {agentRun.summary && (
                      <div className="px-3 py-2.5 rounded text-base" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-accent)", color: "var(--text-secondary)" }}>
                        {agentRun.summary}
                      </div>
                    )}
                    {agentRun.reflection && (
                      <div className="px-3 py-2.5 rounded text-base flex items-start gap-2"
                        style={{ background: "var(--accent-subtle)", border: "1px solid var(--accent)" }}>
                        <Sparkles size={12} strokeWidth={1.5} className="flex-shrink-0 mt-0.5" style={{ color: "var(--accent)" }} />
                        <span style={{ color: "var(--text-primary)" }}>{agentRun.reflection}</span>
                      </div>
                    )}
                    <ArtifactCards artifacts={agentRun.artifacts} setActiveView={setActiveView} />
                    <button onClick={() => { setAgentRun(IDLE_AGENT); setTaskInput(""); }}
                      className="flex items-center gap-2 text-base px-3 py-1.5 rounded mt-1"
                      style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-secondary)" }}>
                      <RefreshCw size={11} strokeWidth={1.5} /> New task
                    </button>
                  </div>
                )}
                <div ref={tasksEndRef} />
              </div>
            )}
          </div>

          {/* ── Task input ─── */}
          {(agentRun.phase === "idle" || agentRun.phase === "error") && (
            <div className="px-3 pb-3 pt-2 flex-shrink-0" style={{ borderTop: "1px solid var(--border)" }}>
              <textarea
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void handlePlanTask(); } }}
                placeholder="Describe what you want to study… (Enter to plan)"
                rows={2}
                className="focus-ring w-full resize-none text-[13px] mb-2"
              />
              <button
                onClick={() => void handlePlanTask()}
                disabled={!taskInput.trim()}
                className="btn-primary w-full"
                style={{ opacity: !taskInput.trim() ? 0.5 : 1 }}>
                <Sparkles size={16} strokeWidth={2} /> Plan
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Step result renderer (small inline view) ────────────────────────────────
function StepResultView({ tool, result }: { tool: string; result: Record<string, unknown> }) {
  if (tool === "retrieve_notes") {
    const titles = result.titles as string[] ?? [];
    return (
      <div className="space-y-0.5">
        {titles.length === 0 ? <p className="text-base" style={{ color: "var(--text-muted)" }}>No notes found</p>
          : titles.map((t, i) => <p key={i} className="text-base" style={{ color: "var(--text-secondary)" }}>📄 {t}</p>)}
      </div>
    );
  }
  if (tool === "rag_search") {
    return <p className="text-base leading-relaxed" style={{ color: "var(--text-secondary)" }}>{String(result.answer || "").slice(0, 300)}</p>;
  }
  if (tool === "summarize_note") {
    return <p className="text-base leading-relaxed whitespace-pre-wrap" style={{ color: "var(--text-secondary)" }}>{String(result.summary || "").slice(0, 300)}</p>;
  }
  if (tool === "generate_quiz") {
    return <p className="text-base" style={{ color: "var(--text-secondary)" }}>Quiz created: {String(result.count || 0)} questions</p>;
  }
  if (tool === "generate_study_plan") {
    return <p className="text-base" style={{ color: "var(--text-secondary)" }}>{String(result.days || 0)}-day plan for {String(result.subject || "")}</p>;
  }
  if (tool === "run_premortem") {
    const failures = result.failures as Array<{ gap: string }> ?? [];
    return (
      <div className="space-y-0.5">
        {failures.slice(0, 3).map((f, i) => <p key={i} className="text-base" style={{ color: "var(--text-secondary)" }}>⚠ {f.gap}</p>)}
      </div>
    );
  }
  if (tool === "so_what_chain") {
    const chain = result.chain as string[] ?? [];
    return (
      <div className="space-y-0.5">
        {chain.map((c, i) => <p key={i} className="text-base" style={{ color: "var(--text-secondary)" }}>→ {c}</p>)}
      </div>
    );
  }
  if (tool === "find_weak_topics") {
    const topics = result.weak_topics as string[] ?? [];
    return <p className="text-base" style={{ color: "var(--text-secondary)" }}>{topics.length > 0 ? topics.join(", ") : "No weak topics found"}</p>;
  }
  if (tool === "schedule_review") {
    return <p className="text-base" style={{ color: "var(--text-secondary)" }}>Scheduled for {String(result.scheduled_for || "upcoming")} ✓</p>;
  }
  return <p className="text-base" style={{ color: "var(--text-muted)" }}>{JSON.stringify(result).slice(0, 120)}</p>;
}

type AppView = "quiz" | "editor" | "planner" | "lecture" | "dashboard" | "graph" | "pricing" | "settings" | "essay";

// ─── Artifact cards rendered after task completes ────────────────────────────
function ArtifactCards({
  artifacts, setActiveView,
}: {
  artifacts: AgentArtifacts;
  setActiveView: (v: AppView) => void;
}) {
  const cards: React.ReactNode[] = [];

  if (artifacts.quiz) {
    cards.push(
      <button key="quiz"
        onClick={() => setActiveView("quiz")}
        className="w-full text-left px-3 py-2.5 rounded transition-colors"
        style={{ background: "var(--accent-subtle)", border: "1px solid var(--accent)" }}>
        <div className="flex items-center gap-2">
          <HelpCircle size={13} style={{ color: "var(--accent)" }} />
          <span className="text-base font-semibold" style={{ color: "var(--accent)" }}>Quiz ready</span>
        </div>
        <p className="text-base mt-0.5" style={{ color: "var(--text-secondary)" }}>{artifacts.quiz.title} · {artifacts.quiz.count} questions</p>
      </button>
    );
  }

  if (artifacts.study_plan) {
    cards.push(
      <button key="plan"
        onClick={() => setActiveView("planner")}
        className="w-full text-left px-3 py-2.5 rounded transition-colors"
        style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--border-accent)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; }}>
        <div className="flex items-center gap-2">
          <BarChart2 size={13} style={{ color: "var(--text-secondary)" }} />
          <span className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>Study plan created</span>
        </div>
        <p className="text-base mt-0.5" style={{ color: "var(--text-secondary)" }}>
          {artifacts.study_plan.plan?.length ?? 0} days · {artifacts.study_plan.subject} · View in Planner →
        </p>
      </button>
    );
  }

  if (artifacts.review_session) {
    cards.push(
      <div key="review" className="px-3 py-2.5 rounded"
        style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2">
          <Clock size={13} style={{ color: "var(--text-secondary)" }} />
          <span className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>Review scheduled</span>
        </div>
        <p className="text-base mt-0.5" style={{ color: "var(--text-muted)" }}>
          Spaced repetition session added to your planner
        </p>
      </div>
    );
  }

  if (artifacts.summary) {
    cards.push(
      <div key="summary" className="px-3 py-2.5 rounded"
        style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2 mb-1">
          <BookOpen size={13} style={{ color: "var(--text-secondary)" }} />
          <span className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>Summary — {artifacts.summary.title}</span>
        </div>
        <p className="text-base leading-relaxed whitespace-pre-wrap" style={{ color: "var(--text-secondary)" }}>
          {artifacts.summary.summary?.slice(0, 300)}
        </p>
      </div>
    );
  }

  if (artifacts.premortem) {
    cards.push(
      <div key="premortem" className="px-3 py-2.5 rounded space-y-1"
        style={{ background: "var(--error-subtle)", border: "1px solid var(--error)" }}>
        <div className="flex items-center gap-2">
          <AlertCircle size={13} style={{ color: "var(--error)" }} />
          <span className="text-base font-semibold" style={{ color: "var(--error)" }}>Top failure modes</span>
        </div>
        {(artifacts.premortem.failures || []).map((f: any, i: number) => (
          <p key={i} className="text-base" style={{ color: "var(--text-secondary)" }}>⚠ {f.gap || f.fix}</p>
        ))}
      </div>
    );
  }

  if (artifacts.answer) {
    cards.push(
      <div key="answer" className="px-3 py-2.5 rounded"
        style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}>
        <p className="text-base leading-relaxed" style={{ color: "var(--text-primary)" }}>
          {artifacts.answer.answer?.slice(0, 400)}
        </p>
        {artifacts.answer.sources && (artifacts.answer.sources as any[]).length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {(artifacts.answer.sources as any[]).map((s: any, i: number) => (
              <span key={i} style={{ fontSize: 10, padding: "2px 6px", borderRadius: 8, background: "var(--bg-hover)", color: "var(--text-muted)", border: "1px solid var(--border)" }}>
                📄 {s.title || "Note"}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  return cards.length > 0 ? <div className="space-y-2">{cards}</div> : null;
}
