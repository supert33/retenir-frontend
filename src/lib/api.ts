// API client for communicating with the FastAPI backend

import { createBrowserClient } from "@supabase/ssr";

import type { UserProfile, Drawing, GraphSnapshot, Note, PipelineExecutionResult, Quiz, QuizAnalysis, StudySession, Document, ArtifactRecord } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// Singleton Supabase client — reused across all API calls
let _supabase: ReturnType<typeof createBrowserClient> | null = null;
function getSupabaseClient() {
  if (!_supabase) {
    _supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder",
    );
  }
  return _supabase;
}

async function getAuthToken(): Promise<string | null> {
  try {
    const { data } = await getSupabaseClient().auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

async function getHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = await getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  } else {
    // Fallback for local dev without Supabase
    headers["X-User-Id"] = "local-user";
  }
  return headers;
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getAuthToken();
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return { "X-User-Id": "local-user" };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = await getHeaders();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers as Record<string, string> || {}) },
  });

  if (res.status === 402) {
    const body = await res.json();
    const detail = body.detail || body;
    const err = Object.assign(new Error(String(detail)), { status: 402, detail });
    throw err;
  }

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${text}`);
  }

  return res.json();
}

// ── Health ──────────────────────────────────────────
export async function checkHealth() {
  return request<Record<string, unknown>>("/api/v1/health");
}

// ── RAG Chat ────────────────────────────────────────
export async function ragQuery(query: string) {
  return request<{ answer: string; sources: string[] }>("/api/v1/rag/search", {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

// ── Chat Completions ────────────────────────────────
export async function chatCompletion(messages: { role: string; content: string }[], options?: { max_tokens?: number; temperature?: number }) {
  return request<{ choices: { message: { content: string } }[] }>("/api/v1/chat/completions", {
    method: "POST",
    body: JSON.stringify({ messages, ...options }),
  });
}

// ── Smart Notes ─────────────────────────────────────
export async function generateSmartNotes(text: string) {
  const res = await request<{ choices: { message: { content: string } }[] }>("/api/v1/chat/completions", {
    method: "POST",
    body: JSON.stringify({
      messages: [
        { role: "system", content: "You are a study assistant. Rewrite the following notes in a clear, structured, concise format with headings, bullet points, and key terms highlighted. Return only the improved notes." },
        { role: "user", content: text },
      ],
    }),
  });
  return { note: res.choices?.[0]?.message?.content ?? text };
}

// ── File Upload (extract text) ──────────────────────
export async function extractText(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/api/v1/extract_text`, {
    method: "POST",
    headers: authHeaders,
    body: formData,
  });
  if (res.status === 402) {
    const body = await res.json();
    const detail = body.detail || body;
    const err = Object.assign(new Error(String(detail)), { status: 402, detail });
    throw err;
  }
  if (!res.ok) throw new Error(`Upload failed: ${res.statusText}`);
  return res.json() as Promise<{ text: string }>;
}

// ── Document Operations ─────────────────────────────
export async function uploadDocument(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/api/v1/documents/upload`, {
    method: "POST",
    headers: authHeaders,
    body: formData,
  });
  if (res.status === 402) {
    const body = await res.json();
    const detail = body.detail || body;
    const err = Object.assign(new Error(String(detail)), { status: 402, detail });
    throw err;
  }
  if (!res.ok) throw new Error(`Document upload failed: ${res.statusText}`);
  return res.json() as Promise<{ document_id: string; filename: string; extracted_text?: string }>;
}

export async function fetchDocuments() {
  return request<{ documents: Document[] }>("/api/v1/documents");
}

export async function getDocumentUrl(id: string): Promise<string> {
  const token = await getAuthToken();
  const base = `${API_BASE}/api/v1/documents/${encodeURIComponent(id)}/download`;
  return token ? `${base}?token=${token}` : base;
}

export async function analyzeDocument(id: string) {
  return request<{ note: Record<string, unknown> }>(`/api/v1/documents/${encodeURIComponent(id)}/analyze`, {
    method: "POST",
  });
}

// ── YouTube ─────────────────────────────────────────
export async function processYouTube(url: string) {
  return request<{ transcript: string; study_note?: string; method: string; video_id: string; char_count: number }>(
    "/api/v1/youtube/process",
    { method: "POST", body: JSON.stringify({ url }) }
  );
}

// ── Transcription ───────────────────────────────────
export async function transcribeAudio(audioBlob: Blob, filename: string) {
  const formData = new FormData();
  formData.append("file", audioBlob, filename);
  const authHeaders = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/api/v1/audio/transcriptions`, {
    method: "POST",
    headers: authHeaders,
    body: formData,
  });
  if (res.status === 402) {
    const body = await res.json();
    const detail = body.detail || body;
    const err = Object.assign(new Error(String(detail)), { status: 402, detail });
    throw err;
  }
  if (!res.ok) throw new Error(`Transcription failed: ${res.statusText}`);
  return res.json() as Promise<{ text: string }>;
}

// ── Billing ─────────────────────────────────────────
export async function getBillingStatus() {
  return request<Record<string, unknown>>("/api/v1/billing/status");
}

export async function getBillingUsage() {
  return request<{ usage: { action: string; credits_used: number; created_at: string }[] }>("/api/v1/billing/usage");
}

export async function getProfile() {
  return request<UserProfile>("/api/v1/profile");
}

export async function updateProfile(patch: Record<string, unknown>) {
  return request<Record<string, unknown>>("/api/v1/profile", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function getPlans() {
  return request<{ plans: Record<string, unknown>[]; recommended: string }>("/api/v1/billing/plans");
}

export async function subscribeTier(tier: string) {
  return request<Record<string, unknown>>("/api/v1/billing/subscribe", {
    method: "POST",
    body: JSON.stringify({ tier }),
  });
}

export async function getTopups() {
  return request<Record<string, unknown>>("/api/v1/billing/topups");
}

export async function purchaseTopup(packIndex: number) {
  return request<Record<string, unknown>>("/api/v1/billing/topup", {
    method: "POST",
    body: JSON.stringify({ pack_index: packIndex }),
  });
}

// ── Vault / Index ───────────────────────────────────
export async function getIndexStatus() {
  return request<Record<string, unknown>>("/api/v1/stats/index");
}

export async function syncVault() {
  return request<Record<string, unknown>>("/api/v1/vault/sync", { method: "POST" });
}

export async function fetchGraphSnapshot() {
  return request<GraphSnapshot>("/api/v1/graph");
}

// ── WebSocket helpers ───────────────────────────────
export function wsUrl(path: string) {
  const base = API_BASE.replace("http://", "ws://").replace("https://", "wss://");
  return `${base}${path}`;
}

export async function wsUrlWithAuth(path: string) {
  const base = API_BASE.replace("http://", "ws://").replace("https://", "wss://");
  const token = await getAuthToken();
  const sep = path.includes("?") ? "&" : "?";
  return token ? `${base}${path}${sep}token=${token}` : `${base}${path}`;
}

// ── Stripe Checkout ─────────────────────────────────
export async function createStripeCheckout(type: "subscription" | "topup", tier?: string, packIndex?: number) {
  return request<{ checkout_url: string; session_id: string }>("/api/v1/stripe/create-checkout", {
    method: "POST",
    body: JSON.stringify({ type, tier: tier || "", pack_index: packIndex ?? -1 }),
  });
}

export async function createStripePortal() {
  return request<{ portal_url: string }>("/api/v1/stripe/create-portal", {
    method: "POST",
  });
}

// ── Notes CRUD ──────────────────────────────────────
export async function fetchNotes() {
  return request<{ notes: Note[] }>("/api/v1/notes");
}

export async function saveNote(note: Note) {
  return request<{ note: Note }>("/api/v1/notes", {
    method: "POST",
    body: JSON.stringify(note),
  });
}

export async function updateNoteApi(id: string, patch: Partial<Note>) {
  return request<{ note: Note }>(`/api/v1/notes/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function deleteNoteApi(id: string) {
  return request<{ status: string }>(`/api/v1/notes/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// ── Quiz ────────────────────────────────────────────
export async function generateQuiz(noteIds: string[], numQuestions: number = 5, mode: string = 'standard') {
  return request<{ quiz: Record<string, unknown> }>("/api/v1/quiz/generate", {
    method: "POST",
    body: JSON.stringify({ note_ids: noteIds, num_questions: numQuestions, mode }),
  });
}

export async function submitQuizApi(payload: {
  quiz_id?: string;
  title: string;
  source_note_ids: string[];
  answers: Array<{
    question_id: string;
    question: string;
    correct_answer?: string;
    user_answer: string;
    confidence: number;
    bloom_level?: string;
    explanation?: string;
  }>;
}) {
  return request<{ analysis: QuizAnalysis }>("/api/v1/quiz/submit", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ── Study Sessions ───────────────────────────────────
export async function fetchStudySessions(weekStart?: string, dueOnly: boolean = false) {
  const searchParams = new URLSearchParams();
  if (weekStart) searchParams.set("week_start", weekStart);
  if (dueOnly) searchParams.set("due_only", "true");
  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";
  return request<{ sessions: StudySession[]; summary: Record<string, number> }>(`/api/v1/study-sessions${suffix}`);
}

export async function updateStudySessionApi(id: string, patch: Partial<StudySession>) {
  return request<{ session: StudySession }>(`/api/v1/study-sessions/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function createStudySessionApi(session: Omit<StudySession, "id" | "created_at">) {
  return request<{ session: StudySession }>("/api/v1/study-sessions", {
    method: "POST",
    body: JSON.stringify(session),
  });
}

// ── Drawings ────────────────────────────────────────
export async function fetchDrawings(noteId?: string) {
  const suffix = noteId ? `?note_id=${encodeURIComponent(noteId)}` : "";
  return request<{ drawings: Drawing[] }>(`/api/v1/drawings${suffix}`);
}

export async function saveDrawingApi(drawing: Partial<Drawing>) {
  return request<{ drawing: Drawing }>("/api/v1/drawings", {
    method: "POST",
    body: JSON.stringify(drawing),
  });
}

export async function deleteDrawingApi(id: string) {
  return request<{ status: string; id: string }>(`/api/v1/drawings/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function generateDrawingQuizApi(id: string) {
  return request<{ quiz: Quiz }>(`/api/v1/drawings/${encodeURIComponent(id)}/generate-quiz`, {
    method: "POST",
  });
}

export async function convertDrawingToNoteApi(id: string, targetNoteId?: string) {
  return request<{ note: Record<string, unknown> }>(`/api/v1/drawings/${encodeURIComponent(id)}/convert-to-note`, {
    method: "POST",
    body: JSON.stringify({ target_note_id: targetNoteId }),
  });
}

// ── Chat History ────────────────────────────────────
export interface ChatMessagePayload {
  id: string;
  role: string;
  content: string;
  sources?: string[];
  timestamp: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessagePayload[];
  created_at: string;
  updated_at: string;
}

export async function getChatHistory() {
  return request<{ sessions: ChatSession[] }>("/api/v1/chat/history");
}

export async function saveChatSession(sessionId: string, messages: ChatMessagePayload[], title?: string) {
  return request<{ status: string; session_id: string }>("/api/v1/chat/history", {
    method: "POST",
    body: JSON.stringify({ session_id: sessionId, messages, title: title ?? "" }),
  });
}

export async function deleteChatSession(sessionId: string) {
  return request<{ status: string }>(`/api/v1/chat/history/${encodeURIComponent(sessionId)}`, {
    method: "DELETE",
  });
}

// ── Agentic Pipelines ───────────────────────────────
export async function executeStudyPackPipeline(noteId: string, options?: { confidence?: number; scoreHint?: number; quizQuestions?: number }) {
  return request<PipelineExecutionResult>("/api/v1/pipeline/execute", {
    method: "POST",
    body: JSON.stringify({
      template: "note_to_study_pack",
      note_id: noteId,
      confidence: options?.confidence ?? 3,
      score_hint: options?.scoreHint ?? 0.82,
      quiz_questions: options?.quizQuestions ?? 10,
    }),
  });
}

// Vault export URL helper (unauthenticated fallback — vault export is typically public-ish)
export function exportVaultUrl(): string {
  return `${API_BASE}/api/v1/vault/export`;
}

// Authenticated file download: fetches with Authorization header, returns a blob object URL
export async function downloadWithAuth(path: string, fallbackFilename = 'download', forceFallback = false): Promise<void> {
  const headers = await getHeaders();
  const res = await fetch(`${API_BASE}${path}`, { headers });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`Download failed (${res.status}): ${text}`);
  }
  const blob = await res.blob();
  let filename = fallbackFilename;
  if (!forceFallback) {
    const disposition = res.headers.get('Content-Disposition') ?? '';
    const match = disposition.match(/filename\*?=["']?([^;"'\n]+)["']?/i);
    if (match?.[1]) {
      filename = match[1].trim();
    }
  }
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(blobUrl);
}

// Web clip
export async function clipWebpage(url: string) {
  return request<{ title: string; content: string; source_url: string }>(
    '/api/v1/web/clip', { method: 'POST', body: JSON.stringify({ url }) }
  );
}

// Essay diff
export async function essayDiff(draft_a: string, draft_b: string) {
  return request<{ argument_changes: string; stronger_draft: number; reason: string; what_was_lost: string; what_was_gained: string }>(
    '/api/v1/essay/diff', { method: 'POST', body: JSON.stringify({ draft_a, draft_b }) }
  );
}

// Note versions
export async function listNoteVersions(noteId: string) {
  return request<{ versions: any[] }>(`/api/v1/notes/${noteId}/versions`);
}
export async function restoreNoteVersion(noteId: string, versionId: string) {
  return request<{ restored: boolean; note: any }>(`/api/v1/notes/${noteId}/versions/${versionId}/restore`, { method: 'POST' });
}
export function exportNoteUrl(noteId: string): string {
  return `${API_BASE}/api/v1/notes/${noteId}/export/pdf`;
}
export function exportAnkiUrl(quizId: string): string {
  return `${API_BASE}/api/v1/quiz/${encodeURIComponent(quizId)}/export/anki`;
}
export async function downloadAnki(quizId: string): Promise<void> {
  return downloadWithAuth(exportAnkiUrl(quizId), `quiz-${quizId}.tsv`, true);
}

// Recall
export async function scheduleRecall(note_id: string, note_title: string, subject: string) {
  return request<{ session: any }>('/api/v1/recall/schedule', { method: 'POST', body: JSON.stringify({ note_id, note_title, subject }) });
}
export async function evaluateRecall(note_id: string, recall_text: string) {
  return request<any>('/api/v1/recall/evaluate', { method: 'POST', body: JSON.stringify({ note_id, recall_text }) });
}

// Study plan
export async function generateStudyPlan(subject: string, exam_date: string, hours_per_day = 2) {
  return request<{ plan: any[]; days_until_exam: number; subject: string }>(
    '/api/v1/study-plan/generate', { method: 'POST', body: JSON.stringify({ subject, exam_date, hours_per_day }) }
  );
}
export async function createExam(subject: string, exam_date: string, notes?: string) {
  return request<{ exam: any }>('/api/v1/exams', { method: 'POST', body: JSON.stringify({ subject, exam_date, notes }) });
}
export async function listExams() {
  return request<{ exams: any[] }>('/api/v1/exams');
}
export function exportIcsUrl(): string {
  return `${API_BASE}/api/v1/study-sessions/export/ics`;
}
export async function downloadIcs(): Promise<void> {
  return downloadWithAuth('/api/v1/study-sessions/export/ics', 'retenir-schedule.ics');
}


// Graph
export async function generateGraphLinks() {
  return request<{ links_created: number }>('/api/v1/graph/generate-links', { method: 'POST' });
}
export async function gapAnalysis(syllabus_text: string) {
  return request<{ coverage: any[]; gap_count: number; weak_count: number }>(
    '/api/v1/graph/gap-analysis', { method: 'POST', body: JSON.stringify({ syllabus_text }) }
  );
}

// Pre-mortem
export async function runPremortem(subject: string, days_until: number) {
  return request<{ failure_modes: any[] }>('/api/v1/premortem/run', { method: 'POST', body: JSON.stringify({ subject, days_until }) });
}

// So-what chain
export async function soWhat(concept: string, chain: string[]) {
  return request<{ level: number; so_what: string; done: boolean }>(
    '/api/v1/so-what', { method: 'POST', body: JSON.stringify({ concept, chain }) }
  );
}

// Profile fingerprint
export async function getLearningFingerprint() {
  return request<{ by_mode: Record<string, number>; best_mode: string; insight: string }>('/api/v1/profile/fingerprint');
}

// ── Agent (planner + tool loop) ─────────────────────────────────────────────

export interface AgentEvent {
  type: 'start' | 'plan' | 'wave_start' | 'wave_done' | 'step_start' | 'step_result' | 'step_error' | 'complete' | 'error';
  task?: string;
  steps?: AgentStep[];
  total?: number;
  step?: number;
  tool?: string;
  reason?: string;
  result?: Record<string, unknown>;
  error?: string;
  summary?: string;
  reflection?: string;
  artifacts?: AgentArtifacts;
  steps_completed?: number;
  elapsed_seconds?: number;
  message?: string;
  // Wave events
  wave?: number;
  parallel?: boolean;
  total_waves?: number;
  step_indices?: number[];
  results_count?: number;
  // Plan event
  estimated_seconds?: number;
}

export interface AgentPlanResponse {
  task_id: string;
  steps: AgentStep[];
  estimated_seconds: number;
}

export interface AgentTaskRecord {
  id: string;
  goal: string;
  status: 'planned' | 'running' | 'completed' | 'failed';
  plan: AgentStep[];
  results: Record<string, unknown>;
  created_at: string;
}

export interface AgentStep {
  step: number;
  tool: string;
  args: Record<string, unknown>;
  reason: string;
}

export interface AgentArtifacts {
  quiz?: { quiz_id: string; count: number; title: string };
  summary?: { summary: string; title: string };
  study_plan?: { plan: unknown[]; subject: string; exam_date: string };
  review_session?: { session_id: string; scheduled_for: string };
  answer?: { answer: string; sources: unknown[] };
  premortem?: { failure_count: number; subject: string; failures: unknown[] };
  so_what?: { concept: string; chain: string[] };
}

export async function* runAgentTask(
  task: string,
  maxSteps = 6,
): AsyncGenerator<AgentEvent> {
  const headers = await getHeaders();
  const res = await fetch(`${API_BASE}/api/v1/agent/run`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ task, max_steps: maxSteps }),
  });

  if (res.status === 402) {
    const body = await res.json();
    const err = Object.assign(new Error(String(body.detail || body)), { status: 402, detail: body.detail });
    throw err;
  }
  if (res.status === 429) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`Rate limit: ${body.detail || 'Too many requests'}`);
  }
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${await res.text().catch(() => '')}`);
  }
  if (!res.body) return;

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          yield JSON.parse(line.slice(6)) as AgentEvent;
        } catch {
          // skip malformed SSE line
        }
      }
    }
  }
}

export async function listAgentTools() {
  return request<{ tools: Record<string, { description: string; args: Record<string, string> }> }>(
    '/api/v1/agent/tools',
  );
}

// ── SSE helper shared by runAgentTask / executeAgentTask ──────────────────────
async function* _readSSE(res: Response): AsyncGenerator<AgentEvent> {
  if (!res.body) return;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try { yield JSON.parse(line.slice(6)) as AgentEvent; } catch { /* skip */ }
      }
    }
  }
}

async function _ssePost(url: string, body: unknown): Promise<Response> {
  const headers = await getHeaders();
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  if (res.status === 402) {
    const b = await res.json();
    throw Object.assign(new Error(String(b.detail || b)), { status: 402, detail: b.detail });
  }
  if (res.status === 429) {
    const b = await res.json().catch(() => ({}));
    throw new Error(`Rate limit: ${b.detail || 'Too many requests'}`);
  }
  if (!res.ok) throw new Error(`API ${res.status}: ${await res.text().catch(() => '')}`);
  return res;
}

export async function planAgentTask(task: string, maxSteps = 8): Promise<AgentPlanResponse> {
  return request<AgentPlanResponse>('/api/v1/agent/plan', {
    method: 'POST',
    body: JSON.stringify({ task, max_steps: maxSteps }),
  });
}

export async function* executeAgentTask(
  taskId: string,
  planOverride?: AgentStep[],
): AsyncGenerator<AgentEvent> {
  const body: Record<string, unknown> = {};
  if (planOverride) body.plan_override = planOverride;
  const res = await _ssePost(`${API_BASE}/api/v1/agent/execute/${taskId}`, body);
  yield* _readSSE(res);
}

export async function getAgentTasks(): Promise<{ tasks: AgentTaskRecord[] }> {
  return request<{ tasks: AgentTaskRecord[] }>('/api/v1/agent/tasks');
}

export async function rerunAgentTask(taskId: string): Promise<AgentPlanResponse> {
  return request<AgentPlanResponse>(`/api/v1/agent/tasks/${taskId}/rerun`, { method: 'POST' });
}

// ---------------------------------------------------------------------------
// Autopilot
// ---------------------------------------------------------------------------

export interface AutopilotBlock {
  time: string;
  duration_min: number;
  activity: string;
  topic: string;
}

export interface AutopilotPlan {
  greeting: string;
  focus_subject: string;
  blocks: AutopilotBlock[];
  tip: string;
}

export interface AutopilotStatus {
  enabled: boolean;
  plan: AutopilotPlan | null;
  plan_date: string | null;
  today: string;
  stale: boolean;
}

export async function getAutopilotStatus(): Promise<AutopilotStatus> {
  return request<AutopilotStatus>('/api/v1/autopilot/status');
}

export async function generateAutopilotPlan(): Promise<{ plan: AutopilotPlan; plan_date: string; exams: unknown[]; weak_topics: string[] }> {
  return request('/api/v1/autopilot/generate', { method: 'POST' });
}

export async function setAutopilotEnabled(enabled: boolean): Promise<{ autopilot_enabled: boolean }> {
  return request('/api/v1/autopilot/toggle', {
    method: 'PATCH',
    body: JSON.stringify({ enabled }),
  });
}

// ---------------------------------------------------------------------------
// Agent Memory + Artifacts
// ---------------------------------------------------------------------------

export interface AgentMemoryEntry {
  id: number;
  memory_type: string;
  content: string;
  subject: string;
  created_at: string;
}

export async function getAgentMemory(): Promise<{ memories: AgentMemoryEntry[] }> {
  return request('/api/v1/agent/memory');
}


export async function listArtifacts(artifactType?: string): Promise<{ artifacts: ArtifactRecord[] }> {
  const qs = artifactType ? `?artifact_type=${artifactType}` : '';
  return request(`/api/v1/artifacts${qs}`);
}

export async function saveArtifact(artifact: { type: string; title: string; content: Record<string, unknown>; source_task?: string | null }) {
  return request<{ artifact: ArtifactRecord }>("/api/v1/artifacts", {
    method: "POST",
    body: JSON.stringify(artifact),
  });
}

export async function deleteArtifact(id: string): Promise<{ deleted: boolean }> {
  return request(`/api/v1/artifacts/${id}`, { method: 'DELETE' });
}

// ---------------------------------------------------------------------------
// Student Profile
// ---------------------------------------------------------------------------

export interface StudentProfile {
  user_id: string;
  subjects: string[];
  weekly_study_hours: number;
  learning_preferences: Record<string, unknown>;
  exam_dates: Array<{ subject: string; exam_date: string }>;
  weak_topics: string[];
  updated_at?: string;
}

export async function getStudentProfile(): Promise<StudentProfile> {
  return request('/api/v1/student-profile');
}

export async function updateStudentProfile(data: {
  subjects?: string[];
  weekly_study_hours?: number;
  learning_preferences?: Record<string, unknown>;
}): Promise<{ updated: boolean }> {
  return request('/api/v1/student-profile', { method: 'PATCH', body: JSON.stringify(data) });
}
