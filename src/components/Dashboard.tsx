"use client";

import { useEffect, useRef, useState } from "react";
import { useAppStore } from "@/lib/store";
import { saveNote, processYouTube, fetchStudySessions, getAutopilotStatus, generateAutopilotPlan, clipWebpage, type AutopilotPlan } from "@/lib/api";
import { runStudyPackPipeline } from "@/lib/studyPack";
import {
  Calendar,
  Mic,
  FileText,
  GraduationCap,
  PenTool,
  Upload,
  Youtube,
  BookOpen,
  PanelLeft,
  PanelRight,
  ArrowRight,
  Zap,
  FolderOpen,
  Clock,
  Globe,
  X,
  Loader2,
} from "lucide-react";

export default function Dashboard() {
  const setActiveView = useAppStore((s) => s.setActiveView);
  const addNote = useAppStore((s) => s.addNote);
  const addDocument = useAppStore((s) => s.addDocument);
  const setActiveNoteId = useAppStore((s) => s.setActiveNoteId);
  const notes = useAppStore((s) => s.notes);
  const billing = useAppStore((s) => s.billing);
  const serverOnline = useAppStore((s) => s.serverOnline);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const agentPanelOpen = useAppStore((s) => s.agentPanelOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const toggleAgentPanel = useAppStore((s) => s.toggleAgentPanel);
  const user = useAppStore((s) => s.user);
  const studySessions = useAppStore((s) => s.studySessions);
  const pushAgentMessage = useAppStore((s) => s.pushAgentMessage);
  const setPipelineSteps = useAppStore((s) => s.setPipelineSteps);
  const upsertStudySession = useAppStore((s) => s.upsertStudySession);
  const addPipelineOutput = useAppStore((s) => s.addPipelineOutput);

  const [now, setNow] = useState(() => Date.now());
  const [showYoutubeModal, setShowYoutubeModal] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [processingYoutube, setProcessingYoutube] = useState(false);
  const [clipUrl, setClipUrl] = useState("");
  const [clippingWeb, setClippingWeb] = useState(false);
  const [autopilotPlan, setAutopilotPlan] = useState<AutopilotPlan | null>(null);
  const [autopilotEnabled, setAutopilotEnabled] = useState(false);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const today = new Date().toDateString();
    const lastBriefing = localStorage.getItem("retenir_last_briefing");
    if (lastBriefing !== today) {
      localStorage.setItem("retenir_last_briefing", today);
      fetchStudySessions().then((data: Record<string, unknown>) => {
        const sessions = (data?.sessions as Array<Record<string, unknown>>) || [];
        const dueCount = sessions.filter((s) => !s.completed).length;
        if (dueCount > 0 && pushAgentMessage) {
          pushAgentMessage({ id: crypto.randomUUID(), type: "info",
            text: `Good morning — ${dueCount} review${dueCount > 1 ? "s" : ""} due today`,
            timestamp: new Date().toISOString() });
        }
      }).catch(() => {});
    }
  }, []);

  // Fetch autopilot plan on mount
  useEffect(() => {
    getAutopilotStatus().then((status) => {
      setAutopilotEnabled(status.enabled);
      if (status.plan) setAutopilotPlan(status.plan);
      // Auto-generate if enabled but stale
      if (status.enabled && status.stale) {
        generateAutopilotPlan().then((r) => setAutopilotPlan(r.plan)).catch(() => {});
      }
    }).catch(() => {});
  }, []);

  const handleNewNote = () => {
    const id = crypto.randomUUID();
    const note = {
      id,
      title: "Untitled Note",
      content: "",
      tags: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    addNote(note);
    saveNote(note).catch(() => {});
    setActiveNoteId(id);
    setActiveView("editor");
  };

  const handleNewDrawingNote = () => {
    const id = crypto.randomUUID();
    const note = {
      id,
      title: "Untitled Drawing",
      content: "",
      tags: ["drawing"],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    addNote(note);
    saveNote(note).catch(() => {});
    setActiveNoteId(id);
    setActiveView("editor");
  };

  const handleUploadFile = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const { extractText, transcribeAudio, uploadDocument } = await import("@/lib/api");
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const audioExts = ["mp3", "m4a", "wav", "ogg", "flac", "webm", "mp4", "mov"];
    const textExts = ["txt", "md", "markdown"];
    const docExts = ["pdf", "pptx", "docx", "doc", "ppt", "png", "jpg", "jpeg", "webp"];
    const csvExts = ["csv"];
    let content = "";
    try {
      if (ext === "pdf") {
        const res = await uploadDocument(file);
        addDocument({
          id: res.document_id,
          user_id: "",
          filename: file.name,
          content_type: file.type || "application/pdf",
          size_bytes: file.size,
          storage_path: "",
          created_at: new Date().toISOString()
        });
        content = res.extracted_text || `[[pdf:${res.document_id}]]\n\n(Waiting for analysis...)`;
      } else if (docExts.includes(ext)) {
        const res = await extractText(file);
        content = res.text || "";
      } else if (textExts.includes(ext) || csvExts.includes(ext)) {
        content = await file.text();
      } else if (audioExts.includes(ext)) {
        const res = await transcribeAudio(file, file.name);
        content = res.text || "";
      } else {
        pushAgentMessage({ id: crypto.randomUUID(), type: "warning", text: `Unsupported: .${ext} — try PDF, PPTX, DOCX, TXT, MP3, MP4`, timestamp: new Date().toISOString() });
        return;
      }
    } catch {
      pushAgentMessage({ id: crypto.randomUUID(), type: "error", text: `Failed to process ${file.name}`, timestamp: new Date().toISOString() });
      return;
    }
    const noteId = crypto.randomUUID();
    const note = {
      id: noteId,
      title: file.name.replace(/\.[^.]+$/, ""),
      content,
      tags: [ext, "imported"],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      agent_status: "processing" as const,
      word_count: content.split(/\s+/).filter(Boolean).length,
    };
    addNote(note);
    saveNote(note).catch(() => {});
    setActiveNoteId(noteId);
    setActiveView("editor");
    void runStudyPackPipeline({ noteId, setPipelineSteps, pushAgentMessage, upsertStudySession, addPipelineOutput }).catch((err: unknown) => {
      pushAgentMessage({ id: crypto.randomUUID(), type: "error", text: `Study pack failed: ${err instanceof Error ? err.message : String(err)}`, timestamp: new Date().toISOString() });
    });
  };

  const handleYoutubeSubmit = async () => {
    if (!youtubeUrl.trim() || processingYoutube) return;
    setProcessingYoutube(true);
    try {
      const res = await processYouTube(youtubeUrl.trim());
      const noteContent = (res.study_note || res.transcript || "").trim();
      const noteId = crypto.randomUUID();
      const note = {
        id: noteId,
        title: `YouTube: ${res.video_id}`,
        content: noteContent,
        tags: ["youtube", "video", "summarized"],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        agent_status: "processing" as const,
        word_count: noteContent.split(/\s+/).filter(Boolean).length,
      };
      addNote(note);
      saveNote(note).catch(() => {});
      setActiveNoteId(noteId);
      setActiveView("editor");
      setShowYoutubeModal(false);
      setYoutubeUrl("");
      pushAgentMessage({ id: crypto.randomUUID(), type: "success", text: `YouTube video processed — ${res.char_count.toLocaleString()} chars (${res.method})`, timestamp: new Date().toISOString() });
      void runStudyPackPipeline({ noteId, setPipelineSteps, pushAgentMessage, upsertStudySession, addPipelineOutput }).catch((err: unknown) => {
        pushAgentMessage({ id: crypto.randomUUID(), type: "error", text: `Study pack failed: ${err instanceof Error ? err.message : String(err)}`, timestamp: new Date().toISOString() });
      });
    } catch (e: unknown) {
      const is402 = (e as { status?: number })?.status === 402;
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: is402
          ? "⚡ YouTube processing requires a subscription. Go to Settings → Billing to upgrade your plan."
          : "Failed to process YouTube URL. Check that the URL is valid.",
        timestamp: new Date().toISOString(),
      });
    }
    setProcessingYoutube(false);
  };

  const handleWebClip = async () => {
    if (!clipUrl.trim() || clippingWeb) return;
    setClippingWeb(true);
    try {
      const result = await clipWebpage(clipUrl.trim());
      const noteId = crypto.randomUUID();
      const note = {
        id: noteId,
        title: result.title || "Web Clip",
        content: `Source: ${result.source_url}\n\n${result.content}`,
        tags: ["web-clip", "imported"],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        word_count: result.content.split(/\s+/).filter(Boolean).length,
      };
      addNote(note);
      saveNote(note).catch(() => {});
      setActiveNoteId(noteId);
      setActiveView("editor");
      setClipUrl("");
      pushAgentMessage({ id: crypto.randomUUID(), type: "success", text: `Clipped ${result.title || result.source_url}`, timestamp: new Date().toISOString() });
    } catch {
      pushAgentMessage({ id: crypto.randomUUID(), type: "error", text: "Web clip failed. Check the URL and backend.", timestamp: new Date().toISOString() });
    }
    setClippingWeb(false);
  };

  const quickActions = [
    { emoji: "🎤", label: "Live Lecture", desc: "Record & transcribe", color: "#EDE9FE", onClick: () => setActiveView("lecture") },
    { emoji: "📝", label: "New Note", desc: "Blank page", color: "#E0F2FE", onClick: handleNewNote },
    { emoji: "📂", label: "Upload File", desc: "PDF, PPTX, DOCX…", color: "#FEF3C7", onClick: handleUploadFile },
    { emoji: "✏️", label: "Drawing Note", desc: "Diagram or mind map", color: "#F3E8FF", onClick: handleNewDrawingNote },
    { emoji: "▶️", label: "YouTube Notes", desc: "Paste a video URL", color: "#FFE4E6", onClick: () => setShowYoutubeModal(true) },
    { emoji: "🎓", label: "Quick Quiz", desc: "Test your knowledge", color: "#DBEAFE", onClick: () => setActiveView("quiz") },
    { emoji: "📅", label: "Study Plan", desc: "AI schedule", color: "#D1FAE5", onClick: () => setActiveView("planner") },
  ];

  const displayName = user?.display_name || "Student";
  const dueCount = studySessions.filter((s) => !s.completed && getSessionDateTime(s).getTime() <= now).length;
  const nextSession = [...studySessions]
    .filter((s) => !s.completed)
    .sort((a, b) => getSessionDateTime(a).getTime() - getSessionDateTime(b).getTime())[0];

  return (
    <div className="h-full overflow-y-auto" style={{ background: "var(--bg-primary)" }}>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".pdf,.pptx,.ppt,.docx,.doc,.txt,.md,.markdown,.mp3,.m4a,.wav,.ogg,.flac,.webm,.mp4,.mov,.png,.jpg,.jpeg,.webp,.csv"
        onChange={handleFileSelected}
      />

      {/* Topbar removed for cleaner dashboard */}

      {/* ── Page body ────────────────────────────────────────── */}
      <div className="w-full mx-auto" style={{ maxWidth: "var(--max-width)", padding: "var(--space-16) 0 var(--space-24)" }}>

        {/* Page title */}
        <h1
          style={{
            fontSize: "40px",
            fontWeight: 700,
            letterSpacing: "-0.025em",
            lineHeight: 1.2,
            color: "var(--text-primary)",
            marginBottom: "4px",
            marginTop: "2px",
          }}
        >
          Good {getTimeOfDay()}, {displayName}
        </h1>
        <p style={{ fontSize: "15px", color: "var(--text-muted)", marginBottom: "40px", lineHeight: 1.5 }}>
          {serverOnline
            ? `${notes.length} note${notes.length !== 1 ? "s" : ""} in your workspace`
            : "Backend offline — start the server to use AI features"}
        </p>

        {/* Stats row removed */}

        {/* ── Next review banner ───────────────────────────── */}
        {nextSession && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "24px",
              marginBottom: "48px",
              padding: "24px",
              borderRadius: "var(--radius)",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
              <div style={{ padding: "8px", borderRadius: "var(--radius)", background: "var(--accent-subtle)", flexShrink: 0 }}>
                <Calendar size={14} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)", marginBottom: "1px" }}>Next review</p>
                <p style={{ fontSize: "13px", fontWeight: 500, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {nextSession.topic}
                </p>
                <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  {nextSession.subject} · {formatSessionDate(nextSession)}
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveView("planner")}
              style={{
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: 500,
                borderRadius: "var(--radius)",
                background: "var(--bg-tertiary)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border)",
                cursor: "pointer",
                flexShrink: 0,
              }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-elevated)")}
              onMouseLeave={e => (e.currentTarget.style.background = "var(--bg-tertiary)")}
            >
              Open planner
            </button>
          </div>
        )}

        {/* ── Autopilot banner ──────────────────────────────── */}
        {autopilotEnabled && autopilotPlan && (
          <div className="surface-card p-6 mb-12">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-[var(--accent-subtle)] text-[var(--accent)]">
                  <Zap size={20} strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">Today's study plan</h2>
                  <p className="text-sm text-[var(--text-muted)] mt-0.5">{autopilotPlan.greeting}</p>
                </div>
              </div>
              <button
                disabled={generatingPlan}
                onClick={async () => {
                  setGeneratingPlan(true);
                  try {
                    const r = await generateAutopilotPlan();
                    setAutopilotPlan(r.plan);
                  } catch {}
                  setGeneratingPlan(false);
                }}
                className="btn-secondary text-xs"
              >
                {generatingPlan ? <Loader2 size={14} className="animate-spin" /> : null}
                {generatingPlan ? "Generating…" : "Regenerate"}
              </button>
            </div>
            
            <div className="flex flex-col gap-2">
              {autopilotPlan.blocks.map((block, i) => (
                <div key={i} className="flex items-center gap-4 py-2 px-3 rounded-md bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] text-[13px]">
                  <span className="text-[var(--text-muted)] w-12 text-right font-mono text-xs">{block.time}</span>
                  <span className="text-[var(--accent)] font-medium w-12">{block.duration_min}m</span>
                  <span className="text-[var(--text-primary)] flex-1 font-medium">{block.activity}</span>
                  <span className="text-[var(--text-muted)] text-right truncate max-w-[200px]">{block.topic}</span>
                </div>
              ))}
            </div>
            {autopilotPlan.tip && (
              <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex items-start gap-2">
                <span className="text-base leading-none">💡</span>
                <p className="text-xs text-[var(--text-secondary)] italic leading-relaxed">{autopilotPlan.tip}</p>
              </div>
            )}
          </div>
        )}

        {!autopilotEnabled && (
          <div
            style={{
              marginBottom: "48px",
              padding: "24px",
              borderRadius: "var(--radius)",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <p style={{ fontSize: "13px", fontWeight: 500, color: "var(--text-primary)", margin: 0 }}>
                🤖 Study Autopilot
              </p>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>
                Get a personalised daily plan each morning based on your exams and weak topics
              </p>
            </div>
            <button
              disabled={generatingPlan}
              onClick={async () => {
                setGeneratingPlan(true);
                try {
                  const { setAutopilotEnabled: apiToggle } = await import("@/lib/api");
                  await apiToggle(true);
                  setAutopilotEnabled(true);
                  const r = await generateAutopilotPlan();
                  setAutopilotPlan(r.plan);
                } catch {
                  // silent
                }
                setGeneratingPlan(false);
              }}
              style={{
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: 500,
                borderRadius: "var(--radius)",
                background: "var(--accent)",
                color: "#fff",
                border: "none",
                cursor: generatingPlan ? "not-allowed" : "pointer",
                flexShrink: 0,
                opacity: generatingPlan ? 0.7 : 1,
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              {generatingPlan ? <Loader2 size={12} className="animate-spin" /> : null}
              {generatingPlan ? "Starting…" : "Enable"}
            </button>
          </div>
        )}

        {/* ── Get started — linked page cards ─────────────── */}
        <div className="mb-12">
          <h2 className="section-header">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {quickActions.map(({ emoji, label, color, desc, onClick }) => (
              <button
                key={label}
                onClick={onClick}
                className="surface-card p-4 text-left premium-hover group"
              >
                <div 
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-xl mb-4"
                  style={{ background: color }}
                >
                  {emoji}
                </div>
                <p className="text-[13px] font-semibold text-[var(--text-primary)] mb-1 group-hover:text-[var(--accent)] transition-colors">
                  {label}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                  {desc}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* ── Recent pages ────────────────────────────────── */}
        {notes.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-header !mb-0">Recent Pages</h2>
              <button
                onClick={() => setActiveView("editor")}
                className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                View all <ArrowRight size={14} strokeWidth={1.5} />
              </button>
            </div>
            <div>
              {notes.slice(0, 6).map((note) => (
                <button
                  key={note.id}
                  onClick={() => { setActiveNoteId(note.id); setActiveView("editor"); }}
                  className="interactive-fade"
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "10px 12px",
                    textAlign: "left",
                    borderRadius: "var(--radius)",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                >
                  <FileText size={14} strokeWidth={1.5} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
                  <span
                    style={{
                      flex: 1,
                      fontSize: "14px",
                      color: "var(--text-primary)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {note.title || "Untitled"}
                  </span>
                  {note.folder && (
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "11px",
                        color: "var(--text-muted)",
                        padding: "2px 8px",
                        borderRadius: "4px",
                        background: "var(--bg-tertiary)",
                        flexShrink: 0,
                      }}
                    >
                      <FolderOpen size={10} strokeWidth={1.5} /> {note.folder}
                    </span>
                  )}
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "12px",
                      color: "var(--text-muted)",
                      flexShrink: 0,
                    }}
                  >
                    <Clock size={11} strokeWidth={1.5} />
                    {formatRelative(note.updated_at)}
                  </span>
                  {note.agent_status === "processing" && (
                    <span
                      className="pulse-dot"
                      style={{
                        width: "6px",
                        height: "6px",
                        borderRadius: "50%",
                        background: "var(--accent)",
                        flexShrink: 0,
                      }}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Empty state ──────────────────────────────────── */}
        {notes.length === 0 && serverOnline && (
          <div style={{ textAlign: "center", padding: "48px 0" }}>
            <span style={{ fontSize: "48px", display: "block", marginBottom: "16px" }}>✨</span>
            <h3 style={{ fontSize: "16px", fontWeight: 600, color: "var(--text-primary)", marginBottom: "6px" }}>
              Start your first page
            </h3>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "20px" }}>
              Create a note, record a lecture, or upload a document.
            </p>
            <button
              onClick={handleNewNote}
              style={{
                padding: "8px 20px",
                fontSize: "13px",
                fontWeight: 500,
                borderRadius: "var(--radius)",
                background: "var(--accent)",
                color: "#fff",
                border: "none",
                cursor: "pointer",
              }}
            >
              New page
            </button>
          </div>
        )}
      </div>

      {/* ── YouTube Modal ──────────────────────────────────── */}
      {showYoutubeModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 50,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,0,0.15)",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "440px",
              padding: "24px",
              borderRadius: "var(--radius)",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ padding: "8px", borderRadius: "var(--radius)", background: "rgba(255,0,0,0.12)" }}>
                  <Youtube size={16} strokeWidth={1.5} style={{ color: "#FF0000" }} />
                </div>
                <div>
                  <h2 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>YouTube Notes</h2>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Transcribe and structure a video</p>
                </div>
              </div>
              <button
                onClick={() => { setShowYoutubeModal(false); setYoutubeUrl(""); }}
                style={{ padding: "4px", background: "transparent", border: "none", cursor: "pointer", color: "var(--text-muted)", borderRadius: "var(--radius)" }}
                onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <X size={15} strokeWidth={1.5} />
              </button>
            </div>
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void handleYoutubeSubmit()}
              placeholder="https://youtube.com/watch?v=..."
              style={{
                width: "100%",
                padding: "10px 12px",
                fontSize: "13px",
                outline: "none",
                marginBottom: "12px",
                background: "var(--bg-tertiary)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
                borderRadius: "var(--radius)",
                boxSizing: "border-box",
              }}
              autoFocus
            />
            <p style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "16px" }}>
              Supports YouTube, Shorts, and most public videos. Transcript is auto-extracted, structured, and indexed.
            </p>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => void handleYoutubeSubmit()}
                disabled={processingYoutube || !youtubeUrl.trim()}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  padding: "9px",
                  fontSize: "13px",
                  fontWeight: 600,
                  borderRadius: "var(--radius)",
                  background: "var(--accent)",
                  color: "white",
                  border: "none",
                  cursor: "pointer",
                  opacity: (processingYoutube || !youtubeUrl.trim()) ? 0.45 : 1,
                }}
              >
                {processingYoutube ? <Loader2 size={14} className="animate-spin" /> : <Youtube size={14} strokeWidth={1.5} />}
                {processingYoutube ? "Processing…" : "Generate Notes"}
              </button>
              <button
                onClick={() => { setShowYoutubeModal(false); setYoutubeUrl(""); }}
                style={{
                  padding: "9px 16px",
                  fontSize: "13px",
                  fontWeight: 500,
                  borderRadius: "var(--radius)",
                  background: "var(--bg-tertiary)",
                  color: "var(--text-secondary)",
                  border: "1px solid var(--border)",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

function formatRelative(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(dateStr).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function getSessionDateTime(session: { week_start?: string; day_of_week: number; hour: number }) {
  const base = session.week_start ? new Date(`${session.week_start}T00:00:00`) : new Date();
  const result = new Date(base);
  result.setDate(base.getDate() + session.day_of_week);
  result.setHours(session.hour, 0, 0, 0);
  return result;
}

function formatSessionDate(session: { week_start?: string; day_of_week: number; hour: number }) {
  const date = getSessionDateTime(session);
  return date.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric" });
}
