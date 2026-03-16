// Global app store using Zustand
import { create } from "zustand";
import type { Note, AgentMessage, ChatMessage, BillingStatus, PipelineStep, AppSettings, Theme, UserProfile, Workspace, StudySession, PipelineOutputCard, Drawing, Quiz, QuizAnalysis, Document } from "./types";

const SETTINGS_KEY = "retenir_settings";

const DEFAULT_SETTINGS: AppSettings = {
  theme: "obsidian",
  editorFontSize: 15,
  noteFormat: "cornell",
  autoSave: true,
  autoIndex: true,
  showWordCount: true,
  compactSidebar: false,
};

function loadSettings(): AppSettings {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(SETTINGS_KEY) : null;
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
    }
  } catch {
    // ignore parse errors
  }
  return DEFAULT_SETTINGS;
}

function saveSettings(settings: AppSettings) {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }
  } catch {
    // ignore storage errors
  }
}

interface AppState {
  // ── Sidebar ───────────────────────────
  sidebarOpen: boolean;
  agentPanelOpen: boolean;
  toggleSidebar: () => void;
  toggleAgentPanel: () => void;

  // ── Active view / note ────────────────
  activeView: "dashboard" | "editor" | "lecture" | "quiz" | "graph" | "planner" | "pricing" | "settings" | "essay";
  setActiveView: (v: AppState["activeView"]) => void;
  activeNoteId: string | null;
  setActiveNoteId: (id: string | null) => void;

  // ── User profile ──────────────────────
  user: UserProfile | null;
  setUser: (u: UserProfile | null) => void;

  // ── Workspaces ────────────────────────
  workspaces: Workspace[];
  setWorkspaces: (w: Workspace[]) => void;
  activeWorkspaceId: string | null;
  setActiveWorkspaceId: (id: string | null) => void;
  addWorkspace: (w: Workspace) => void;

  // ── Notes ─────────────────────────────
  notes: Note[];
  setNotes: (notes: Note[]) => void;
  addNote: (note: Note) => void;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;

  // ── Study Sessions ────────────────────
  studySessions: StudySession[];
  setStudySessions: (sessions: StudySession[]) => void;
  upsertStudySession: (session: StudySession) => void;

  drawings: Drawing[];
  setDrawings: (drawings: Drawing[]) => void;
  upsertDrawing: (drawing: Drawing) => void;
  deleteDrawing: (id: string) => void;

  // ── Documents ─────────────────────────
  documents: Document[];
  setDocuments: (documents: Document[]) => void;
  addDocument: (document: Document) => void;
  deleteDocument: (id: string) => void;

  // ── Agent messages ────────────────────
  agentMessages: AgentMessage[];
  pushAgentMessage: (msg: AgentMessage) => void;
  dismissAgentMessage: (id: string) => void;

  // ── Pipeline ──────────────────────────
  pipelineSteps: PipelineStep[];
  setPipelineSteps: (steps: PipelineStep[]) => void;
  updatePipelineStep: (id: string, status: PipelineStep["status"]) => void;
  clearPipeline: () => void;
  pipelineOutputs: PipelineOutputCard[];
  addPipelineOutput: (card: PipelineOutputCard) => void;
  clearPipelineOutputs: () => void;

  activeQuiz: Quiz | null;
  setActiveQuiz: (quiz: Quiz | null) => void;
  quizAnalysis: QuizAnalysis | null;
  setQuizAnalysis: (analysis: QuizAnalysis | null) => void;

  // ── Chat ──────────────────────────────
  chatMessages: ChatMessage[];
  addChatMessage: (msg: ChatMessage) => void;
  clearChat: () => void;

  // ── Billing ───────────────────────────
  billing: BillingStatus | null;
  setBilling: (b: BillingStatus) => void;

  // ── Server status ─────────────────────
  serverOnline: boolean;
  setServerOnline: (v: boolean) => void;

  // ── Settings ──────────────────────────
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  setTheme: (theme: Theme) => void;

  // ── Folders ───────────────────────────
  expandedFolders: string[];
  toggleFolder: (id: string) => void;

  // ── Settings tab ──────────────────────
  activeSettingsTab: string;
  setActiveSettingsTab: (tab: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarOpen: true,
  agentPanelOpen: true,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  toggleAgentPanel: () => set((s) => ({ agentPanelOpen: !s.agentPanelOpen })),

  activeView: "dashboard",
  setActiveView: (v) => set({ activeView: v }),
  activeNoteId: null,
  setActiveNoteId: (id) => set({ activeNoteId: id }),

  user: null,
  setUser: (u) => set({ user: u }),

  workspaces: [],
  setWorkspaces: (w) => set({ workspaces: w }),
  activeWorkspaceId: null,
  setActiveWorkspaceId: (id) => set({ activeWorkspaceId: id }),
  addWorkspace: (w) => set((s) => ({ workspaces: [...s.workspaces, w] })),

  notes: [],
  setNotes: (notes) => set({ notes }),
  addNote: (note) => set((s) => ({ notes: [note, ...s.notes] })),
  updateNote: (id, patch) =>
    set((s) => ({
      notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    })),
  deleteNote: (id) =>
    set((s) => ({
      notes: s.notes.filter((n) => n.id !== id),
      activeNoteId: s.activeNoteId === id ? null : s.activeNoteId,
    })),

  studySessions: [],
  setStudySessions: (sessions) => set({ studySessions: sessions }),
  upsertStudySession: (session) =>
    set((s) => ({
      studySessions: [session, ...s.studySessions.filter((existing) => existing.id !== session.id)],
    })),

  drawings: [],
  setDrawings: (drawings) => set({ drawings }),
  upsertDrawing: (drawing) =>
    set((s) => ({
      drawings: [drawing, ...s.drawings.filter((existing) => existing.id !== drawing.id)],
    })),
  deleteDrawing: (id) =>
    set((s) => ({ drawings: s.drawings.filter((drawing) => drawing.id !== id) })),

  documents: [],
  setDocuments: (documents) => set({ documents }),
  addDocument: (document) => set((s) => ({ documents: [document, ...s.documents] })),
  deleteDocument: (id) =>
    set((s) => ({ documents: s.documents.filter((d) => d.id !== id) })),

  agentMessages: [],
  pushAgentMessage: (msg) =>
    set((s) => ({ agentMessages: [msg, ...s.agentMessages].slice(0, 50) })),
  dismissAgentMessage: (id) =>
    set((s) => ({ agentMessages: s.agentMessages.filter((m) => m.id !== id) })),

  pipelineSteps: [],
  setPipelineSteps: (steps) => set({ pipelineSteps: steps }),
  updatePipelineStep: (id, status) =>
    set((s) => ({
      pipelineSteps: s.pipelineSteps.map((step) =>
        step.id === id ? { ...step, status } : step
      ),
    })),
  clearPipeline: () => set({ pipelineSteps: [] }),
  pipelineOutputs: [],
  addPipelineOutput: (card) =>
    set((s) => ({
      pipelineOutputs: [card, ...s.pipelineOutputs.filter((existing) => existing.id !== card.id)].slice(0, 10),
    })),
  clearPipelineOutputs: () => set({ pipelineOutputs: [] }),

  activeQuiz: null,
  setActiveQuiz: (quiz) => set({ activeQuiz: quiz }),
  quizAnalysis: null,
  setQuizAnalysis: (analysis) => set({ quizAnalysis: analysis }),

  chatMessages: [],
  addChatMessage: (msg) =>
    set((s) => ({ chatMessages: [...s.chatMessages, msg] })),
  clearChat: () => set({ chatMessages: [] }),

  billing: null,
  setBilling: (b) => set({ billing: b }),

  serverOnline: false,
  setServerOnline: (v) => set({ serverOnline: v }),

  settings: loadSettings(),
  updateSettings: (patch) =>
    set((s) => {
      const next = { ...s.settings, ...patch };
      saveSettings(next);
      return { settings: next };
    }),
  setTheme: (theme) =>
    set((s) => {
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", theme);
      }
      const next = { ...s.settings, theme };
      saveSettings(next);
      return { settings: next };
    }),

  expandedFolders: [] as string[],
  toggleFolder: (id) =>
    set((s) => ({
      expandedFolders: s.expandedFolders.includes(id)
        ? s.expandedFolders.filter((fid) => fid !== id)
        : [...s.expandedFolders, id],
    })),

  activeSettingsTab: "appearance",
  setActiveSettingsTab: (tab) => set({ activeSettingsTab: tab }),
}));
