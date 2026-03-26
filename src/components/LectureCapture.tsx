"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { wsUrlWithAuth, saveNote, fetchNotes } from "@/lib/api";
import { runStudyPackPipeline } from "@/lib/studyPack";
import {
  Mic,
  Square,
  PanelLeft,
  PanelRight,
  Gauge,
  Clock,
  FileText,
  Loader2,
} from "lucide-react";

export default function LectureCapture() {
  const pushAgentMessage = useAppStore((s) => s.pushAgentMessage);
  const addNote = useAppStore((s) => s.addNote);
  const setActiveView = useAppStore((s) => s.setActiveView);
  const setActiveNoteId = useAppStore((s) => s.setActiveNoteId);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const agentPanelOpen = useAppStore((s) => s.agentPanelOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const toggleAgentPanel = useAppStore((s) => s.toggleAgentPanel);
  const setPipelineSteps = useAppStore((s) => s.setPipelineSteps);
  const upsertStudySession = useAppStore((s) => s.upsertStudySession);
  const addPipelineOutput = useAppStore((s) => s.addPipelineOutput);
  const setActiveQuiz = useAppStore((s) => s.setActiveQuiz);
  const setQuizAnalysis = useAppStore((s) => s.setQuizAnalysis);
  const setNotes = useAppStore((s) => s.setNotes);

  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [structuredNotes, setStructuredNotes] = useState("");
  const [duration, setDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [mode, setMode] = useState<"raw" | "smart">("smart");

  const wsRef = useRef<WebSocket | null>(null);
  const liveWsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000,
        },
      });
      streamRef.current = stream;

      const audioWsUrl = await wsUrlWithAuth("/ws/audio_stream");
      const ws = new WebSocket(audioWsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsRecording(true);
        pushAgentMessage({
          id: crypto.randomUUID(),
          type: "info",
          text: "Live lecture recording started",
          timestamp: new Date().toISOString(),
        });
      };

      ws.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (data.type === "transcript" && !data.is_hallucination) {
            const text = data.text?.trim();
            if (text && text.length > 1) {
              setTranscript((prev) => prev + " " + text);
              if (mode === "smart" && liveWsRef.current?.readyState === WebSocket.OPEN) {
                liveWsRef.current.send(JSON.stringify({ type: "transcript_chunk", text }));
              }
            }
            if (data.audio_stats?.rms) {
              setAudioLevel(data.audio_stats.rms);
            }
          } else if (data.type === "silence_detected") {
            setAudioLevel(0);
          }
        } catch { /* ignore */ }
      };

      ws.onerror = () => {
        pushAgentMessage({
          id: crypto.randomUUID(),
          type: "error",
          text: "Audio connection failed",
          timestamp: new Date().toISOString(),
        });
      };

      if (mode === "smart") {
        const liveWsUrl = await wsUrlWithAuth("/ws/live_lecture");
        const liveWs = new WebSocket(liveWsUrl);
        liveWsRef.current = liveWs;
        liveWs.onmessage = (e) => {
          try {
            const data = JSON.parse(e.data);
            if (data.type === "formatted_chunk") {
              setStructuredNotes((prev) => prev + "\n\n" + data.content);
            } else if (data.type === "credits_exhausted") {
              setIsProcessing(false);
              pushAgentMessage({ id: crypto.randomUUID(), type: "warning",
                text: "⚡ Out of credits — lecture saved up to this point. Upgrade to continue.",
                timestamp: new Date().toISOString() });
              liveWsRef.current?.close();
              liveWsRef.current = null;
            } else if (data.type === "post_recording_quiz") {
              setActiveQuiz(data.quiz);
              setQuizAnalysis(null);
              setActiveView("quiz");
              pushAgentMessage({ id: crypto.randomUUID(), type: "success",
                text: `📝 Quiz ready — ${data.quiz?.questions?.length ?? 0} questions from this lecture`,
                timestamp: new Date().toISOString() });
            } else if (data.type === "session_complete") {
              setIsProcessing(false);
              const noteId: string | null = data.note_id ?? null;
              const mins: number = data.elapsed_minutes ?? 0;
              // Refresh notes store so the backend-saved note is available
              fetchNotes().then((fresh) => { if (fresh?.notes) setNotes(fresh.notes); }).catch(() => {});
              if (noteId) {
                setActiveNoteId(noteId);
                setActiveView("editor");
                pushAgentMessage({ id: crypto.randomUUID(), type: "success",
                  text: `Lecture note saved — ${mins} min recorded`,
                  timestamp: new Date().toISOString() });
                // Auto-run study pack on the now-saved note
                if (mode === "smart") {
                  pushAgentMessage({ id: crypto.randomUUID(), type: "info",
                    text: "Building study pack from lecture...",
                    timestamp: new Date().toISOString() });
                  runStudyPackPipeline({
                    noteId,
                    setPipelineSteps, pushAgentMessage, upsertStudySession, addPipelineOutput,
                  }).catch(() => {});
                }
              }
              liveWsRef.current?.close();
              liveWsRef.current = null;
            }
          } catch { /* ignore */ }
        };
      }

      const audioCtx = new AudioContext({ sampleRate: 16000 });
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);

      const sendPCM = (inputData: Float32Array) => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
        const rms = Math.sqrt(inputData.reduce((sum, v) => sum + v * v, 0) / inputData.length);
        if (rms > 0.001) {
          const pcm = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) {
            const s = Math.max(-1, Math.min(1, inputData[i]));
            pcm[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
          }
          wsRef.current.send(pcm.buffer);
        }
      };

      try {
        await audioCtx.audioWorklet.addModule("/pcm-processor.js");
        const workletNode = new AudioWorkletNode(audioCtx, "pcm-processor");
        workletNode.port.onmessage = (e: MessageEvent<Float32Array>) => sendPCM(e.data);
        source.connect(workletNode);
      } catch {
        // Fallback to ScriptProcessorNode for browsers that don't support AudioWorklet
        const processor = audioCtx.createScriptProcessor(4096, 1, 1);
        processor.onaudioprocess = (e) => sendPCM(e.inputBuffer.getChannelData(0));
        source.connect(processor);
        processor.connect(audioCtx.destination);
      }
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: `Mic access failed: ${msg}`,
        timestamp: new Date().toISOString(),
      });
    }
  }, [mode, pushAgentMessage, setActiveQuiz, setQuizAnalysis, setNotes, setActiveNoteId, setActiveView, setPipelineSteps, upsertStudySession, addPipelineOutput]);

  const stopRecording = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (wsRef.current) {
      try { wsRef.current.send(JSON.stringify({ type: "stop" })); wsRef.current.close(); } catch { /* ignore */ }
      wsRef.current = null;
    }
    if (liveWsRef.current) {
      // Send stop but keep connection open — backend sends session_complete when done
      try { liveWsRef.current.send(JSON.stringify({ type: "stop" })); } catch { /* ignore */ }
      setIsProcessing(true);
      // Safety: force-close after 90s if backend never responds
      setTimeout(() => {
        if (liveWsRef.current) {
          liveWsRef.current.close();
          liveWsRef.current = null;
          setIsProcessing(false);
        }
      }, 90000);
    }
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    if (audioCtxRef.current) { audioCtxRef.current.close(); audioCtxRef.current = null; }
    setIsRecording(false);
    setAudioLevel(0);
  }, []);

  const markImportant = useCallback(() => {
    if (liveWsRef.current?.readyState === WebSocket.OPEN) {
      liveWsRef.current.send(JSON.stringify({ type: 'mark_important', timestamp: Date.now() }));
      pushAgentMessage?.({ id: crypto.randomUUID(), type: 'info',
        text: 'Marked as important — agent will weight this section higher',
        timestamp: new Date().toISOString() });
    }
  }, [pushAgentMessage]);

  useEffect(() => {
    return () => stopRecording();
  }, [stopRecording]);

  const saveAsNote = useCallback(async () => {
    const noteContent = mode === "smart" && structuredNotes ? structuredNotes : transcript;
    if (!noteContent.trim()) return;
    const id = crypto.randomUUID();
    const note = {
      id,
      title: `Lecture Notes — ${new Date().toLocaleDateString()}`,
      content: noteContent,
      tags: ["lecture", "transcription"],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      agent_status: "done" as const,
    };
    addNote(note);
    await saveNote(note).catch(() => {});
    setActiveNoteId(id);
    setActiveView("editor");
    pushAgentMessage({
      id: crypto.randomUUID(),
      type: "success",
      text: "Lecture saved as note",
      timestamp: new Date().toISOString(),
    });

    if (mode === "smart") {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "info",
        text: "Building study pack from lecture notes...",
        timestamp: new Date().toISOString(),
      });

      try {
        await runStudyPackPipeline({
          noteId: id,
          setPipelineSteps,
          pushAgentMessage,
          upsertStudySession,
          addPipelineOutput,
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Study pack pipeline failed";
        pushAgentMessage({
          id: crypto.randomUUID(),
          type: "error",
          text: message,
          timestamp: new Date().toISOString(),
        });
      }
    }
  }, [transcript, structuredNotes, mode, addNote, setActiveNoteId, setActiveView, pushAgentMessage, setPipelineSteps, upsertStudySession, addPipelineOutput]);

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--bg-primary)" }}>
      {/* Header */}
      <div
        className="flex items-center justify-between px-6 h-11 border-b flex-shrink-0"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="flex items-center gap-3">
          {!sidebarOpen && (
            <button onClick={toggleSidebar} className="p-1 rounded" style={{ color: "var(--text-muted)" }}>
              <PanelLeft size={16} strokeWidth={1.5} />
            </button>
          )}
          <div className="flex items-center gap-2">
            <Mic
              size={16}
              strokeWidth={1.5}
              style={{ color: isRecording ? "var(--error)" : "var(--text-muted)" }}
            />
            <span
              className="text-xs font-semibold tracking-wide uppercase"
              style={{ color: "var(--text-muted)" }}
            >
              Live Lecture
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Mode toggle */}
          <div
            className="flex overflow-hidden border"
            style={{ borderColor: "var(--border)", borderRadius: "var(--radius)" }}
          >
            <button
              onClick={() => setMode("raw")}
              disabled={isRecording}
              className="px-3 py-1 text-[11px] font-medium transition-colors"
              style={{
                background: mode === "raw" ? "var(--accent)" : "transparent",
                color: mode === "raw" ? "white" : "var(--text-secondary)",
                opacity: isRecording ? 0.5 : 1,
                cursor: isRecording ? "not-allowed" : "pointer",
              }}
            >
              Raw
            </button>
            <button
              onClick={() => setMode("smart")}
              disabled={isRecording}
              className="px-3 py-1 text-[11px] font-medium transition-colors"
              style={{
                background: mode === "smart" ? "var(--accent)" : "transparent",
                color: mode === "smart" ? "white" : "var(--text-secondary)",
                opacity: isRecording ? 0.5 : 1,
                cursor: isRecording ? "not-allowed" : "pointer",
              }}
            >
              Smart
            </button>
          </div>
          {!agentPanelOpen && (
            <button onClick={toggleAgentPanel} className="p-1 rounded" style={{ color: "var(--text-muted)" }}>
              <PanelRight size={16} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* Recording status strip */}
      {isRecording && (
        <div
          className="flex items-center gap-6 px-6 h-8 border-b flex-shrink-0"
          style={{ borderColor: "var(--border)", background: "var(--bg-secondary)" }}
        >
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "var(--error)" }} />
            <span className="text-[10px] font-bold tracking-widest" style={{ color: "var(--error)" }}>
              REC
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock size={11} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />
            <span className="text-[11px] font-mono" style={{ color: "var(--text-secondary)" }}>
              {formatDuration(duration)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Gauge size={11} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />
            <div
              className="w-20 h-1 rounded-full overflow-hidden"
              style={{ background: "var(--border)" }}
            >
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${Math.min(100, audioLevel * 500)}%`,
                  background: audioLevel > 0.05 ? "var(--success)" : "var(--warning)",
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Post-stop processing strip */}
      {isProcessing && (
        <div
          className="flex items-center gap-3 px-6 h-8 border-b flex-shrink-0"
          style={{ borderColor: "var(--border)", background: "var(--accent-subtle)" }}
        >
          <Loader2 size={12} strokeWidth={1.5} className="animate-spin" style={{ color: "var(--accent)" }} />
          <span className="text-[11px] font-medium" style={{ color: "var(--accent)" }}>
            Saving note · billing · generating quiz…
          </span>
        </div>
      )}

      {/* Content panels */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Raw Transcript */}
        <div
          className="flex-1 flex flex-col border-r overflow-hidden"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="px-4 py-1.5 border-b" style={{ borderColor: "var(--border)" }}>
            <span
              className="text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: "var(--text-muted)" }}
            >
              Transcript
            </span>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {transcript ? (
              <p
                className="text-[13px] leading-relaxed"
                style={{ color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}
              >
                {transcript}
              </p>
            ) : (
              <p className="text-[13px]" style={{ color: "var(--text-muted)" }}>
                {isRecording ? "Listening..." : "Click record to start capturing"}
              </p>
            )}
          </div>
        </div>

        {/* Right: Structured Notes (smart mode) */}
        {mode === "smart" && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-4 py-1.5 border-b" style={{ borderColor: "var(--border)" }}>
              <span
                className="text-[10px] font-semibold uppercase tracking-widest"
                style={{ color: "var(--text-muted)" }}
              >
                Structured Notes
              </span>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {structuredNotes ? (
                <div
                  className="text-[13px] leading-relaxed whitespace-pre-wrap note-content"
                  style={{ color: "var(--text-primary)" }}
                >
                  {structuredNotes}
                </div>
              ) : (
                <p className="text-[13px]" style={{ color: "var(--text-muted)" }}>
                  {isRecording
                    ? "AI is processing your lecture..."
                    : "Structured notes will appear here during recording"}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div
        className="flex items-center justify-center gap-3 px-6 py-4 border-t flex-shrink-0"
        style={{ borderColor: "var(--border)" }}
      >
        {!isRecording ? (
          <button
            onClick={startRecording}
            className="flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold transition-colors"
            style={{
              background: "var(--error)",
              color: "white",
              borderRadius: "var(--radius)",
            }}
          >
            <Mic size={16} strokeWidth={1.5} />
            Start Recording
          </button>
        ) : (
          <>
            <button
              onClick={stopRecording}
              className="flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold border transition-colors"
              style={{
                background: "var(--bg-elevated)",
                color: "var(--text-primary)",
                borderColor: "var(--border)",
                borderRadius: "var(--radius)",
              }}
            >
              <Square size={16} strokeWidth={1.5} />
              Stop Recording
            </button>
            <button
              onClick={markImportant}
              disabled={!isRecording}
              style={{ background: 'var(--warning-subtle, #FEF3C7)', border: '1px solid var(--warning, #F59E0B)',
                       color: 'var(--warning, #F59E0B)', borderRadius: 'var(--radius, 6px)', padding: '6px 12px',
                       fontSize: 12, fontWeight: 600, cursor: isRecording ? 'pointer' : 'not-allowed',
                       opacity: isRecording ? 1 : 0.5 }}>
              ★ Mark Important
            </button>
          </>
        )}

        {(transcript || structuredNotes) && !isRecording && (
          <button
            onClick={saveAsNote}
            className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium transition-colors"
            style={{
              background: "var(--accent)",
              color: "white",
              borderRadius: "var(--radius)",
            }}
          >
            <FileText size={14} strokeWidth={1.5} />
            Save as Note
          </button>
        )}
      </div>
    </div>
  );
}
