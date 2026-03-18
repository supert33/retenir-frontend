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
    { emoji: "🎤", label: "Live Lecture", desc: "Record & transcribe", color: "#3B2F6E", onClick: () => setActiveView("lecture") },
    { emoji: "📝", label: "New Note", desc: "Blank page", color: "#1E3A2F", onClick: handleNewNote },
    { emoji: "📂", label: "Upload File", desc: "PDF, PPTX, DOCX…", color: "#2C2318", onClick: handleUploadFile },
    { emoji: "✏️", label: "Drawing Note", desc: "Diagram or mind map", color: "#1F2937", onClick: handleNewDrawingNote },
    { emoji: "▶️", label: "YouTube Notes", desc: "Paste a video URL", color: "#2D1515", onClick: () => setShowYoutubeModal(true) },
    { emoji: "🎓", label: "Quick Quiz", desc: "Test your knowledge", color: "#1E2B3A", onClick: () => setActiveView("quiz") },
    { emoji: "📅", label: "Study Plan", desc: "AI schedule", color: "#1A2E1A", onClick: () => setActiveView("planner") },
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

      {/* ── Topbar (Notion-style thin bar) ───────────────────── */}
      <div
        className="flex items-center justify-between px-4 h-10 flex-shrink-0 sticky top-0 z-10"
        style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-primary)" }}
      >
        <div className="flex items-center gap-1.5">
          {!sidebarOpen && (
            <button
              onClick={toggleSidebar}
              className="p-1 rounded"
              style={{ color: "var(--text-muted)" }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
            >
              <PanelLeft size={15} strokeWidth={1.5} />
            </button>
          )}
          <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>Home</span>
        </div>
        <div className="flex items-center gap-1">
          {!agentPanelOpen && (
            <button
              onClick={toggleAgentPanel}
              className="p-1 rounded"
              style={{ color: "var(--text-muted)" }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
            >
              <PanelRight size={15} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* ── Page body ────────────────────────────────────────── */}
      <div className="w-full max-w-screen-2xl mx-auto" style={{ padding: "64px 8vw 120px" }}>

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
        <p style={{ fontSize: "14px", color: "var(--text-muted)", marginBottom: "32px" }}>
          {serverOnline
            ? `${notes.length} note${notes.length !== 1 ? "s" : ""} in your workspace`
            : "Backend offline — start the server to use AI features"}
        </p>

        {/* ── Stat row ─────────────────────────────────────── */}
        <div style={{ display: "flex", gap: "16px", marginBottom: "48px", flexWrap: "wrap" }}>
          {[
            { icon: Zap, value: billing?.is_unlimited ? "∞" : (billing?.credits_remaining ?? "—"), label: "credits" },
            { icon: FileText, value: notes.length, label: "notes" },
            { icon: GraduationCap, value: dueCount, label: "due today" },
          ].map(({ icon: Icon, value, label }) => (
            <div
              key={label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "4px 10px",
                borderRadius: "4px",
                background: "var(--bg-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              <Icon size={12} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
              <span style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-primary)" }}>{value}</span>
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{label}</span>
            </div>
          ))}
        </div>

        {/* ── Next review banner ───────────────────────────── */}
        {nextSession && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "24px",
              marginBottom: "48px",
              padding: "16px 20px",
              borderRadius: "6px",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
              <div style={{ padding: "8px", borderRadius: "4px", background: "var(--accent-subtle)", flexShrink: 0 }}>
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
                borderRadius: "4px",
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
          <div
            style={{
              marginBottom: "48px",
              padding: "20px",
              borderRadius: "8px",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-accent)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "16px" }}>🤖</span>
                <div>
                  <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-primary)", margin: 0 }}>
                    Today&apos;s study plan
                  </p>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>
                    {autopilotPlan.greeting}
                  </p>
                </div>
              </div>
              <button
                disabled={generatingPlan}
                onClick={async () => {
                  setGeneratingPlan(true);
                  try {
                    const r = await generateAutopilotPlan();
                    setAutopilotPlan(r.plan);
                  } catch {
                    // silent
                  }
                  setGeneratingPlan(false);
                }}
                style={{
                  padding: "4px 10px",
                  fontSize: "11px",
                  fontWeight: 500,
                  borderRadius: "4px",
                  background: "var(--bg-tertiary)",
                  color: "var(--text-secondary)",
                  border: "1px solid var(--border)",
                  cursor: generatingPlan ? "not-allowed" : "pointer",
                  opacity: generatingPlan ? 0.6 : 1,
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                {generatingPlan ? <Loader2 size={11} className="animate-spin" /> : null}
                {generatingPlan ? "Generating…" : "Regenerate"}
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {autopilotPlan.blocks.map((block, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "6px 10px",
                    borderRadius: "4px",
                    background: "var(--bg-tertiary)",
                    fontSize: "12px",
                  }}
                >
                  <span style={{ color: "var(--text-muted)", fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>{block.time}</span>
                  <span style={{ color: "var(--accent)", flexShrink: 0 }}>{block.duration_min}m</span>
                  <span style={{ color: "var(--text-primary)", flex: 1 }}>{block.activity}</span>
                  <span style={{ color: "var(--text-muted)", flexShrink: 0 }}>{block.topic}</span>
                </div>
              ))}
            </div>
            {autopilotPlan.tip && (
              <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "10px", fontStyle: "italic" }}>
                💡 {autopilotPlan.tip}
              </p>
            )}
          </div>
        )}

        {!autopilotEnabled && (
          <div
            style={{
              marginBottom: "48px",
              padding: "16px 20px",
              borderRadius: "6px",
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
                borderRadius: "4px",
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
        <div style={{ marginBottom: "36px" }}>
          <p style={{ fontSize: "11px", fontWeight: 500, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "12px" }}>
            Get started
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
              gap: "8px",
            }}
          >
            {quickActions.map(({ emoji, label, color, onClick }) => (
              <button
                key={label}
                onClick={onClick}
                style={{
                  textAlign: "left",
                  borderRadius: "4px",
                  border: "1px solid var(--border)",
                  overflow: "hidden",
                  background: "var(--bg-secondary)",
                  cursor: "pointer",
                  transition: "border-color 100ms, box-shadow 100ms",
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border-accent)";
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 1px 8px rgba(0,0,0,0.2)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border)";
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = "none";
                }}
              >
                {/* Card preview strip */}
                <div
                  style={{
                    height: "68px",
                    background: color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "28px",
                  }}
                >
                  {emoji}
                </div>
                {/* Card title */}
                <div style={{ padding: "8px 10px" }}>
                  <p
                    style={{
                      fontSize: "12px",
                      fontWeight: 500,
                      color: "var(--text-primary)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {label}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: "36px" }}>
          <p style={{ fontSize: "11px", fontWeight: 500, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "12px" }}>
            Web clip
          </p>
          <div style={{ padding: "16px", borderRadius: "6px", background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
              <div style={{ padding: "8px", borderRadius: "6px", background: "var(--accent-subtle)" }}>
                <Globe size={14} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
              </div>
              <div>
                <h2 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>Clip a webpage into notes</h2>
                <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Paste a URL and turn it into a saved note.</p>
              </div>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                type="url"
                value={clipUrl}
                onChange={(e) => setClipUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void handleWebClip()}
                placeholder="https://example.com/article"
                style={{ flex: 1, padding: "10px 12px", fontSize: "13px", outline: "none", background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "4px" }}
              />
              <button
                onClick={() => void handleWebClip()}
                disabled={clippingWeb || !clipUrl.trim()}
                style={{ padding: "10px 14px", fontSize: "12px", fontWeight: 600, borderRadius: "4px", background: "var(--accent)", color: "white", border: "none", opacity: clippingWeb || !clipUrl.trim() ? 0.5 : 1 }}
              >
                {clippingWeb ? "Clipping..." : "Clip"}
              </button>
            </div>
          </div>
        </div>

        {/* ── Recent pages ────────────────────────────────── */}
        {notes.length > 0 && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
              <p style={{ fontSize: "11px", fontWeight: 500, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                Recent pages
              </p>
              <button
                onClick={() => setActiveView("editor")}
                style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "var(--text-muted)", background: "transparent", border: "none", cursor: "pointer" }}
                onMouseEnter={e => (e.currentTarget.style.color = "var(--text-secondary)")}
                onMouseLeave={e => (e.currentTarget.style.color = "var(--text-muted)")}
              >
                View all <ArrowRight size={11} strokeWidth={1.5} />
              </button>
            </div>
            <div>
              {notes.slice(0, 6).map((note) => (
                <button
                  key={note.id}
                  onClick={() => { setActiveNoteId(note.id); setActiveView("editor"); }}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "6px 8px",
                    textAlign: "left",
                    borderRadius: "4px",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    transition: "background 80ms",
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
                        padding: "1px 6px",
                        borderRadius: "3px",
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
                borderRadius: "4px",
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
            background: "rgba(0,0,0,0.7)",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "440px",
              padding: "24px",
              borderRadius: "8px",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ padding: "8px", borderRadius: "6px", background: "rgba(255,0,0,0.12)" }}>
                  <Youtube size={16} strokeWidth={1.5} style={{ color: "#FF0000" }} />
                </div>
                <div>
                  <h2 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>YouTube Notes</h2>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Transcribe and structure a video</p>
                </div>
              </div>
              <button
                onClick={() => { setShowYoutubeModal(false); setYoutubeUrl(""); }}
                style={{ padding: "4px", background: "transparent", border: "none", cursor: "pointer", color: "var(--text-muted)", borderRadius: "4px" }}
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
                borderRadius: "4px",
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
                  borderRadius: "4px",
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
                  borderRadius: "4px",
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
