// Types for the Retenir frontend

export type Theme = "obsidian" | "midnight" | "ember" | "nord" | "light";

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  avatar_url?: string;
  study_streak?: number;
  plan_tier: "free" | "core" | "student" | "unlimited";
  credits_remaining: number;
  credits_monthly: number;
  onboarding_complete: boolean;
  tos_accepted_at?: string;
}

export interface Workspace {
  id: string;
  name: string;
  subject: string;
  color: string;
  note_count?: number;
}

export interface Note {
  id: string;
  workspace_id?: string;
  title: string;
  content: string;
  folder?: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  agent_status?: "processing" | "done" | "needs_review";
  word_count?: number;
}

export interface Drawing {
  id: string;
  note_id?: string;
  title: string;
  scene_json: Record<string, unknown>;
  svg_cache?: string;
  description?: string;
  enhanced_description?: string;
  missing_concepts?: string[];
  study_tips?: string[];
  connections?: Array<{ from: string; to: string; logic: string }>;
  detected_type?: "flowchart" | "mind_map" | "labelled_diagram" | "timeline" | "concept_web" | "table" | "freeform";
  related_note_ids: string[];
  created_at?: string;
  updated_at?: string;
}

export interface GraphNodeData {
  id: string;
  title: string;
  kind: "note" | "drawing";
  tags: string[];
  word_count: number;
  connections: number;
  orphan: boolean;
  agent_status?: string;
  description?: string;
  linked_note_id?: string;
}

export interface GraphEdgeData {
  source: string;
  target: string;
  type: "related" | "prerequisite" | "contradiction" | "reference";
  confidence: number;
  reason: string;
}

export interface GraphSnapshot {
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
  summary: {
    orphans: number;
    contradictions: number;
    clusters: Array<{ label: string; count: number }>;
  };
}

export interface Folder {
  id: string;
  name: string;
  parent_id?: string;
  children: Folder[];
  notes: Note[];
  expanded?: boolean;
}

export interface Document {
  id: string;
  user_id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  storage_path: string;
  created_at: string;
}

export interface ArtifactRecord {
  id: string;
  type: string;
  content: Record<string, unknown>;
  source_task: string | null;
  title: string;
  created_at: string;
}

export interface AgentMessage {
  id: string;
  type: "info" | "success" | "warning" | "error" | "progress";
  text: string;
  timestamp: string;
  dismissable?: boolean;
  action?: { label: string; onClick: () => void };
}

export interface PipelineStep {
  id: string;
  label: string;
  icon: string;
  status: "pending" | "running" | "done" | "error";
}

export interface PipelineExecutionResult {
  pipeline: {
    template: string;
    note_id: string;
    steps: PipelineStep[];
    outputs: {
      summary?: string;
      quiz?: {
        id?: string;
        title: string;
        question_count: number;
        questions?: QuizQuestion[];
        created_at?: string;
      };
      review_session?: StudySession;
    };
  };
}

export interface PipelineOutputCard {
  id: string;
  kind: "summary" | "quiz" | "review";
  title: string;
  description: string;
  targetView?: "editor" | "quiz" | "planner";
  targetId?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: string[];
  timestamp: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  type: "multiple_choice" | "short_answer" | "true_false" | "application";
  options?: string[];
  correct_answer?: string;
  bloom_level?: string;
  explanation?: string;
}

export interface Quiz {
  id: string;
  title: string;
  questions: QuizQuestion[];
  source_note_ids: string[];
  created_at: string;
  score?: number;
}

export interface QuizAnalysis {
  score: number;
  correct: number;
  total: number;
  confidence_alignment: number;
  bloom_breakdown: Record<string, { total: number; correct: number }>;
  weak_areas: Array<{
    question_id: string;
    question: string;
    bloom_level: string;
    correct: boolean;
    confidence: number;
    correct_answer: string;
    user_answer: string;
    explanation: string;
  }>;
  recommended_action: string;
  review_session?: StudySession;
}

export interface BillingStatus {
  tier: string;
  tier_name: string;
  credits_remaining: number | null;
  credits_monthly: number | null;
  topup_credits: number;
  is_unlimited: boolean;
  cycle_end: string;
  ai_chat_enabled?: boolean;
}

export interface Plan {
  id: string;
  name: string;
  price_monthly: number;
  credits_monthly: number | null;
  note_limit: number | null;
  ai_chat: boolean;
  features: string[];
  per_credit?: number;
  per_credit_display?: string;
  example_usage?: Record<string, number>;
}

export interface TopupPack {
  index: number;
  credits: number;
  price: number;
  per_credit: string;
  label: string;
  warning?: string;
}

export interface TranscriptionStatus {
  is_recording: boolean;
  duration_seconds: number;
  topics_detected: string[];
  quality_score: number;
}

export interface StudySession {
  id: string;
  note_id?: string;
  day_of_week: number;
  hour: number;
  subject: string;
  topic: string;
  method: "review" | "quiz" | "read" | "lecture" | "recall";
  duration_minutes: number;
  difficulty: "easy" | "medium" | "hard";
  completed: boolean;
  week_start?: string;
  created_at?: string;
}

export interface AppSettings {
  theme: Theme;
  editorFontSize: number;
  noteFormat: "cornell" | "outline" | "freeform";
  autoSave: boolean;
  autoIndex: boolean;
  showWordCount: boolean;
  compactSidebar: boolean;
}
