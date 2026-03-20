"use client";

import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import MDEditor from "@uiw/react-md-editor";
import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.css";
import "katex/dist/contrib/mhchem.mjs";
import mermaid from "mermaid";
import { useAppStore } from "@/lib/store";
import { convertDrawingToNoteApi, deleteDrawingApi, generateDrawingQuizApi, generateSmartNotes, saveDrawingApi, updateNoteApi, deleteNoteApi, chatCompletion, clipWebpage, listNoteVersions, restoreNoteVersion, uploadDocument, analyzeDocument } from "@/lib/api";
import { runStudyPackPipeline } from "@/lib/studyPack";
import DrawingCanvas from "@/components/DrawingCanvas";
import PdfViewer from "@/components/PdfViewer";
import {
  Wand2,
  Tag,
  PanelLeft,
  PanelRight,
  FileText,
  GraduationCap,
  Loader2,
  Bold,
  Italic,
  Strikethrough,
  Link,
  Highlighter,
  Trash2,
  PenTool,
  Shapes,
  Sparkles,
  Lightbulb,
  CircleAlert,
  Download,
  Folder,
  Globe,
  History,
  X,
} from "lucide-react";

import type { Drawing } from "@/lib/types";

const DRAWING_MARKER = "[[drawing:";
const PDF_MARKER = "[[pdf:";

const NOTE_TEMPLATES: Record<string, string> = {
  cornell: `# {{title}}\n\n## Summary\n\n## Key Questions\n- \n\n## Notes\n\n## Key Terms\n`,
  research: `# {{title}}\n\n**Thesis:** \n\n## Evidence\n\n## Methodology\n\n## Conclusion\n`,
  lab: `# {{title}}\n\n**Hypothesis:** \n\n## Procedure\n\n## Results\n\n## Analysis\n`,
  meeting: `# {{title}} — {{date}}\n\n**Attendees:** \n\n## Agenda\n\n## Notes\n\n## Action Items\n- [ ] `,
  essay: `# {{title}}\n\n**Thesis:** \n\n## Introduction\n\n## Body 1\n\n## Body 2\n\n## Conclusion\n`,
};

type AiActionType = "explain" | "simplify" | "expand" | "examples" | "add_to_quiz" | "summarise" | "translate";

const AI_ACTIONS: Array<{ type: AiActionType; label: string; prompt: string }> = [
  {
    type: "explain",
    label: "Explain",
    prompt: "Explain this concept in plain language, as if to a student who is encountering it for the first time. Be concise and use an analogy if helpful.",
  },
  {
    type: "simplify",
    label: "Simplify",
    prompt: "Rewrite this text at a simpler reading level while preserving all the key information.",
  },
  {
    type: "expand",
    label: "Expand",
    prompt: "Elaborate on this concept with more detail, context, and explanation.",
  },
  {
    type: "examples",
    label: "Examples",
    prompt: "Give 3 concrete, real-world examples that illustrate this concept.",
  },
  {
    type: "add_to_quiz",
    label: "Add to Quiz",
    prompt: 'Turn the selected text into one quiz question with 4 multiple choice options. Return JSON: {"question": "string", "options": ["a","b","c","d"], "correct_answer": "string", "explanation": "string", "bloom_level": "string"}',
  },
  {
    type: "summarise",
    label: "Summarise",
    prompt: "Compress the selected text into exactly 2 sentences. Preserve all key facts.",
  },
  {
    type: "translate",
    label: "Translate",
    prompt: "Translate the selected text to French. Return only the translation, no preamble.",
  },
];

const extractText = (node: any): string => {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (node && node.props && node.props.children) return extractText(node.props.children);
  return "";
};

const MermaidPreview = ({ code }: { code: string }) => {
  const [svgStr, setSvgStr] = useState("");
  const theme = useAppStore((s) => s.settings.theme);

  useEffect(() => {
    mermaid.initialize({ 
      startOnLoad: false, 
      theme: theme === "light" ? "dark" : "default" 
    });
    const renderChart = async () => {
      try {
        const id = `mermaid-${crypto.randomUUID()}`;
        const { svg } = await mermaid.render(id, code);
        setSvgStr(svg);
      } catch (err) {
        setSvgStr(`<pre class="text-red-500">${String(err)}</pre>`);
      }
    };
    renderChart();
  }, [code, theme]);
  return <div dangerouslySetInnerHTML={{ __html: svgStr }} />;
};

export default function NoteEditor() {
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const notes = useAppStore((s) => s.notes);
  const updateNote = useAppStore((s) => s.updateNote);
  const deleteNote = useAppStore((s) => s.deleteNote);
  const pushAgentMessage = useAppStore((s) => s.pushAgentMessage);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const agentPanelOpen = useAppStore((s) => s.agentPanelOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const toggleAgentPanel = useAppStore((s) => s.toggleAgentPanel);
  const settings = useAppStore((s) => s.settings);
  const setActiveView = useAppStore((s) => s.setActiveView);
  const setPipelineSteps = useAppStore((s) => s.setPipelineSteps);
  const upsertStudySession = useAppStore((s) => s.upsertStudySession);
  const addPipelineOutput = useAppStore((s) => s.addPipelineOutput);
  const drawings = useAppStore((s) => s.drawings);
  const upsertDrawing = useAppStore((s) => s.upsertDrawing);
  const removeDrawing = useAppStore((s) => s.deleteDrawing);
  const addNote = useAppStore((s) => s.addNote);
  const setActiveNoteId = useAppStore((s) => s.setActiveNoteId);
  const documents = useAppStore((s) => s.documents);
  const addDocument = useAppStore((s) => s.addDocument);
  const setActiveQuiz = useAppStore((s) => s.setActiveQuiz);
  const setQuizAnalysis = useAppStore((s) => s.setQuizAnalysis);

  const note = notes.find((n) => n.id === activeNoteId);
  const [title, setTitle] = useState(note?.title || "");
  const [content, setContent] = useState(note?.content || "");
  const [generating, setGenerating] = useState(false);
  const [buildingStudyPack, setBuildingStudyPack] = useState(false);
  const [saved, setSaved] = useState(true);
  const [showFloatingBar, setShowFloatingBar] = useState(false);
  const [floatingPos, setFloatingPos] = useState({ x: 0, y: 0 });
  const [editingDrawingId, setEditingDrawingId] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState<AiActionType | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [folder, setFolder] = useState(note?.folder || "");
  const [showClipModal, setShowClipModal] = useState(false);
  const [clipUrl, setClipUrl] = useState("");
  const [clipping, setClipping] = useState(false);
  const [editorMode, setEditorMode] = useState<"edit" | "preview">("edit");
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [noteVersions, setNoteVersions] = useState<Array<{ id: string; created_at: string; content?: string }>>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [restoringVersionId, setRestoringVersionId] = useState<string | null>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [analyzingPdfId, setAnalyzingPdfId] = useState<string | null>(null);

  const allFolders = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((n) => { if (n.folder) set.add(n.folder); });
    return Array.from(set).sort();
  }, [notes]);

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  // Track the textarea selection range separately from the DOM selection
  const selectionRangeRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  const noteDrawings = drawings
    .filter((drawing) => drawing.note_id === activeNoteId)
    .sort((left, right) => {
      const leftPos = content.indexOf(`${DRAWING_MARKER}${left.id}]]`);
      const rightPos = content.indexOf(`${DRAWING_MARKER}${right.id}]]`);
      return (leftPos === -1 ? Number.MAX_SAFE_INTEGER : leftPos) - (rightPos === -1 ? Number.MAX_SAFE_INTEGER : rightPos);
    });
  const editingDrawing = noteDrawings.find((drawing) => drawing.id === editingDrawingId) || null;

  const embeddedPdfIds = useMemo(() => {
    const ids = new Set<string>();
    const regex = /\[\[pdf:([^\]]+)\]\]/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
      ids.add(match[1]);
    }
    return Array.from(ids);
  }, [content]);

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setEditingDrawingId(null);
      setShowFloatingBar(false);
      setAiLoading(null);
      setShowExportMenu(false);
      setSaved(true);
      setBuildingStudyPack(false);
      setGenerating(false);
      setFolder(note.folder || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNoteId]); // Only reset when switching notes, not on every backend sync

  const insertTextAtCursor = useCallback((text: string, replaceRange?: { start: number; end: number }) => {
    setContent((previous) => {
      const textarea = editorRef.current;
      const start = replaceRange?.start ?? textarea?.selectionStart ?? previous.length;
      const end = replaceRange?.end ?? textarea?.selectionEnd ?? previous.length;
      const next = `${previous.slice(0, start)}${text}${previous.slice(end)}`;
      requestAnimationFrame(() => {
        if (!textarea) return;
        const caret = start + text.length;
        textarea.focus();
        textarea.selectionStart = caret;
        textarea.selectionEnd = caret;
      });
      return next;
    });
  }, []);

  const wrapSelection = useCallback((before: string, after: string) => {
    const { start, end } = selectionRangeRef.current;
    if (start === end) return; // nothing selected
    const selected = content.slice(start, end);
    const wrapped = `${before}${selected}${after}`;
    setContent((previous) => `${previous.slice(0, start)}${wrapped}${previous.slice(end)}`);
    requestAnimationFrame(() => {
      if (!editorRef.current) return;
      editorRef.current.focus();
      editorRef.current.selectionStart = start;
      editorRef.current.selectionEnd = start + wrapped.length;
    });
  }, [content]);

  const handleToolbarAction = useCallback((action: "bold" | "italic" | "strike" | "highlight" | "link") => {
    switch (action) {
      case "bold": wrapSelection("**", "**"); break;
      case "italic": wrapSelection("*", "*"); break;
      case "strike": wrapSelection("~~", "~~"); break;
      case "highlight": wrapSelection("==", "=="); break;
      case "link": {
        const { start, end } = selectionRangeRef.current;
        const selected = content.slice(start, end);
        const linked = `[${selected}](url)`;
        setContent((previous) => `${previous.slice(0, start)}${linked}${previous.slice(end)}`);
        requestAnimationFrame(() => {
          if (!editorRef.current) return;
          editorRef.current.focus();
          // Place cursor on the "url" placeholder
          const urlStart = start + selected.length + 3;
          editorRef.current.selectionStart = urlStart;
          editorRef.current.selectionEnd = urlStart + 3;
        });
        break;
      }
    }
    setShowFloatingBar(false);
  }, [content, wrapSelection]);

  const handleAiAction = useCallback(async (actionType: AiActionType) => {
    const { start, end } = selectionRangeRef.current;
    if (start === end) return;
    const selectedText = content.slice(start, end);
    if (!selectedText.trim()) return;

    const action = AI_ACTIONS.find((a) => a.type === actionType);
    if (!action) return;

    setAiLoading(actionType);
    setShowFloatingBar(false);

    try {
      const res = await chatCompletion([
        { role: "system", content: action.prompt },
        { role: "user", content: selectedText },
      ]);
      const aiResponse = res.choices?.[0]?.message?.content || "";
      if (aiResponse) {
        const insertion = `\n\n> **${action.label}:** ${aiResponse}\n`;
        setContent((previous) => {
          const insertAt = previous.slice(0, end) + insertion + previous.slice(end);
          return insertAt;
        });
        pushAgentMessage({
          id: crypto.randomUUID(),
          type: "success",
          text: `AI ${action.label.toLowerCase()} inserted`,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (e: unknown) {
      const is402 = (e as { status?: number })?.status === 402;
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: is402
          ? "⚡ AI actions require a subscription. Go to Settings → Billing to upgrade your plan."
          : "AI action failed. Is the backend running?",
        timestamp: new Date().toISOString(),
      });
    }
    setAiLoading(null);
  }, [content, pushAgentMessage]);

  const createDrawingForNote = useCallback(async (replaceRange?: { start: number; end: number }) => {
    if (!activeNoteId) return;

    const drawingId = crypto.randomUUID();
    const marker = `${DRAWING_MARKER}${drawingId}]]`;
    insertTextAtCursor(`${marker}\n`, replaceRange);

    const draft: Drawing = {
      id: drawingId,
      note_id: activeNoteId,
      title: `${title || note?.title || "Untitled"} Diagram`,
      scene_json: {
        elements: [],
        appState: {
          viewBackgroundColor: "#0A0A0A",
          theme: "dark",
        },
        files: {},
      },
      svg_cache: undefined,
      description: "",
      detected_type: "freeform",
      related_note_ids: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    upsertDrawing(draft);
    setEditingDrawingId(drawingId);

    try {
      const response = await saveDrawingApi(draft);
      upsertDrawing({ ...response.drawing, note_id: response.drawing.note_id ?? draft.note_id });
    } catch {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "warning",
        text: "Drawing created locally. It will sync when the backend is available.",
        timestamp: new Date().toISOString(),
      });
    }
  }, [activeNoteId, insertTextAtCursor, note?.title, pushAgentMessage, title, upsertDrawing]);

  // Auto-save
  useEffect(() => {
    if (!activeNoteId || !settings.autoSave) return;
    setSaved(false);
    const timer = setTimeout(() => {
      const patch = {
        title,
        content,
        updated_at: new Date().toISOString(),
        word_count: content.split(/\s+/).filter(Boolean).length,
        ...(folder ? { folder } : {}),
      };
      updateNote(activeNoteId, patch);
      updateNoteApi(activeNoteId, patch).catch(() => {});
      setSaved(true);
    }, 600);
    return () => clearTimeout(timer);
  }, [title, content, folder, activeNoteId, updateNote, settings.autoSave]);

  const updateSelectionRange = useCallback(() => {
    const textarea = editorRef.current;
    if (textarea) {
      selectionRangeRef.current = { start: textarea.selectionStart, end: textarea.selectionEnd };
    }
  }, []);

  // Floating toolbar on text selection
  const handleSelect = useCallback(() => {
    updateSelectionRange();
    const { start, end } = selectionRangeRef.current;
    if (start !== end && containerRef.current && editorRef.current) {
      const textareaRect = editorRef.current.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();
      setFloatingPos({
        x: textareaRect.left - containerRect.left + textareaRect.width / 2,
        y: textareaRect.top - containerRect.top - 10,
      });
      setShowFloatingBar(true);
    } else {
      setShowFloatingBar(false);
    }
  }, [updateSelectionRange]);

  const handleSmartNote = useCallback(async () => {
    if (!content || content.length < 20 || generating) return;
    setGenerating(true);
    pushAgentMessage({
      id: crypto.randomUUID(),
      type: "info",
      text: "Generating smart notes from your content...",
      timestamp: new Date().toISOString(),
    });
    try {
      const res = await generateSmartNotes(content);
      setContent(res.note);
      if (activeNoteId) {
        updateNote(activeNoteId, { content: res.note, agent_status: "done" });
      }
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "success",
        text: "Smart notes generated successfully",
        timestamp: new Date().toISOString(),
      });
    } catch {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: "Failed to generate smart notes",
        timestamp: new Date().toISOString(),
      });
    }
    setGenerating(false);
  }, [content, activeNoteId, generating, updateNote, pushAgentMessage]);

  const handleDelete = useCallback(() => {
    if (!activeNoteId) return;
    deleteNote(activeNoteId);
    deleteNoteApi(activeNoteId).catch(() => {});
    setActiveView("dashboard");
  }, [activeNoteId, deleteNote, setActiveView]);

  const handleExport = useCallback((format: "md" | "json") => {
    if (!note) return;
    setShowExportMenu(false);

    if (format === "md") {
      const blob = new Blob([`# ${title}\n\n${content}`], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.replace(/[^a-z0-9]/gi, "_") || "note"}.md`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const blob = new Blob([JSON.stringify({ id: note.id, title, content, tags: note.tags, created_at: note.created_at, updated_at: note.updated_at }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.replace(/[^a-z0-9]/gi, "_") || "note"}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }, [note, title, content]);

  const insertTemplate = (key: string) => {
    const today = new Date().toLocaleDateString('en-CA');
    const t = NOTE_TEMPLATES[key]
      .replace(/\{\{title\}\}/g, note?.title || 'Untitled')
      .replace(/\{\{date\}\}/g, today);
    setContent(t);
    setShowTemplates(false);
  };

  const handleWebClip = async () => {
    if (!clipUrl.trim() || !note) return;
    setClipping(true);
    try {
      const result = await clipWebpage(clipUrl.trim());
      const clipped = `\n\n---\n*Clipped from [${clipUrl.trim()}](${clipUrl.trim()})*\n\n${result.content}`;
      setContent((prev) => prev + clipped);
      setShowClipModal(false);
      setClipUrl("");
    } catch {
      alert("Failed to clip webpage. Make sure the URL is accessible.");
    } finally {
      setClipping(false);
    }
  };

  const openHistoryModal = useCallback(async () => {
    if (!activeNoteId) return;
    setShowHistoryModal(true);
    setLoadingHistory(true);
    try {
      const result = await listNoteVersions(activeNoteId);
      setNoteVersions(result.versions || []);
    } catch {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: "Could not load note history",
        timestamp: new Date().toISOString(),
      });
    } finally {
      setLoadingHistory(false);
    }
  }, [activeNoteId, pushAgentMessage]);

  const handleRestoreVersion = useCallback(async (versionId: string) => {
    if (!activeNoteId) return;
    setRestoringVersionId(versionId);
    try {
      const result = await restoreNoteVersion(activeNoteId, versionId);
      const restored = result.note as { title?: string; content?: string; updated_at?: string; word_count?: number };
      if (restored.title != null) setTitle(restored.title);
      if (restored.content != null) setContent(restored.content);
      updateNote(activeNoteId, {
        ...(restored.title != null ? { title: restored.title } : {}),
        ...(restored.content != null ? { content: restored.content } : {}),
        ...(restored.updated_at != null ? { updated_at: restored.updated_at } : {}),
        ...(restored.word_count != null ? { word_count: restored.word_count } : {}),
      });
      setSaved(true);
      setShowHistoryModal(false);
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "success",
        text: "Note restored from version history",
        timestamp: new Date().toISOString(),
      });
    } catch {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: "Could not restore that note version",
        timestamp: new Date().toISOString(),
      });
    } finally {
      setRestoringVersionId(null);
    }
  }, [activeNoteId, pushAgentMessage, updateNote]);

  const handlePersistDrawing = useCallback(async (drawing: Drawing) => {
    const response = await saveDrawingApi(drawing);
    upsertDrawing({ ...response.drawing, note_id: response.drawing.note_id ?? drawing.note_id });
    const relatedCount = response.drawing.related_note_ids?.length || 0;
    pushAgentMessage({
      id: crypto.randomUUID(),
      type: "success",
      text: relatedCount > 0 ? `Drawing saved — ${relatedCount} related notes found` : "Drawing saved and indexed",
      timestamp: new Date().toISOString(),
    });
  }, [pushAgentMessage, upsertDrawing]);

  const handleDeleteDrawing = useCallback(async (drawingId: string) => {
    removeDrawing(drawingId);
    setContent((previous) => previous.replace(`${DRAWING_MARKER}${drawingId}]]\n`, "").replace(`${DRAWING_MARKER}${drawingId}]]`, ""));
    await deleteDrawingApi(drawingId).catch(() => {});
  }, [removeDrawing]);

  const handleGenerateDrawingQuiz = useCallback(async (drawingId: string) => {
    try {
      const response = await generateDrawingQuizApi(drawingId);
      setActiveQuiz(response.quiz);
      setQuizAnalysis(null);
      setActiveView("quiz");
      addPipelineOutput({
        id: `drawing-quiz-${drawingId}`,
        kind: "quiz",
        title: response.quiz.title,
        description: `${response.quiz.questions.length} questions from this diagram`,
        targetView: "quiz",
        targetId: response.quiz.id,
      });
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "success",
        text: `Quiz ready from drawing — ${response.quiz.questions.length} questions`,
        timestamp: new Date().toISOString(),
      });
    } catch {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: "Could not generate a quiz from this drawing",
        timestamp: new Date().toISOString(),
      });
    }
  }, [addPipelineOutput, pushAgentMessage, setActiveQuiz, setActiveView, setQuizAnalysis]);

  const handleConvertDrawingToNote = useCallback(async (drawingId: string) => {
    try {
      const response = await convertDrawingToNoteApi(drawingId);
      const raw = response.note;
      const converted = {
        id: raw.id as string,
        title: (raw.title as string) || "Converted Diagram Note",
        content: (raw.content as string) || "",
        folder: raw.folder as string | undefined,
        tags: (raw.tags as string[]) || [],
        created_at: (raw.created_at as string) || new Date().toISOString(),
        updated_at: (raw.updated_at as string) || new Date().toISOString(),
        agent_status: raw.agent_status as "processing" | "done" | "needs_review" | undefined,
        word_count: (raw.word_count as number) || 0,
      };
      addNote(converted);
      setActiveNoteId(converted.id);
      setActiveView("editor");
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "success",
        text: "Diagram converted into a structured note",
        timestamp: new Date().toISOString(),
      });
    } catch {
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: "Could not convert this drawing into a note",
        timestamp: new Date().toISOString(),
      });
    }
  }, [addNote, pushAgentMessage, setActiveNoteId, setActiveView]);

  const handleBuildStudyPack = useCallback(async () => {
    if (!activeNoteId || buildingStudyPack) return;
    setBuildingStudyPack(true);
    try {
      await runStudyPackPipeline({
        noteId: activeNoteId,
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
    } finally {
      setBuildingStudyPack(false);
    }
  }, [activeNoteId, addPipelineOutput, buildingStudyPack, pushAgentMessage, setPipelineSteps, upsertStudySession]);

  const wordCount = content.split(/\s+/).filter(Boolean).length;

  const handleEditorKeyDown = useCallback((event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || !editorRef.current) return;
    const cursor = editorRef.current.selectionStart;
    const lineStart = content.lastIndexOf("\n", Math.max(0, cursor - 1)) + 1;
    const currentLine = content.slice(lineStart, cursor).trim();
    if (currentLine === "/draw") {
      event.preventDefault();
      void createDrawingForNote({ start: lineStart, end: cursor });
    }
  }, [content, createDrawingForNote]);

  const cogLoadRef = useRef<{lastKeyTime: number; keyIntervals: number[]; backspaceCount: number}>({
    lastKeyTime: 0, keyIntervals: [], backspaceCount: 0,
  });

  const handleCogKeyDown = useCallback((e: React.KeyboardEvent) => {
    const now = Date.now();
    const interval = now - cogLoadRef.current.lastKeyTime;
    cogLoadRef.current.lastKeyTime = now;
    if (interval > 0 && interval < 10000) {
      cogLoadRef.current.keyIntervals.push(interval);
      if (cogLoadRef.current.keyIntervals.length > 50)
        cogLoadRef.current.keyIntervals.shift();
    }
    if (e.key === 'Backspace') cogLoadRef.current.backspaceCount++;
  }, []);

  useEffect(() => {
    const iv = setInterval(() => {
      const { keyIntervals, backspaceCount } = cogLoadRef.current;
      if (keyIntervals.length < 10) return;
      const avgInterval = keyIntervals.reduce((a, b) => a + b, 0) / keyIntervals.length;
      const recentAvg = keyIntervals.slice(-5).reduce((a, b) => a + b, 0) / 5;
      if (recentAvg > avgInterval * 3 && backspaceCount > 20) {
        if (typeof pushAgentMessage === 'function') pushAgentMessage({ id: crypto.randomUUID(), type: 'info',
          text: "You've been stuck for a while. Want to try a quiz on the basics first?",
          timestamp: new Date().toISOString() });
        cogLoadRef.current.backspaceCount = 0;
      }
    }, 60000);
    return () => clearInterval(iv);
  }, [pushAgentMessage]);

  if (!note) {
    return (
      <div className="h-full flex items-center justify-center" style={{ background: "var(--bg-primary)" }}>
        <div className="text-center">
          <FileText size={40} strokeWidth={1} className="mx-auto mb-4" style={{ color: "var(--border-accent)" }} />
          <p className="text-[13px] mb-1" style={{ color: "var(--text-secondary)" }}>No note selected</p>
          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Select a note from the sidebar or create a new one
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--bg-primary)" }}>
      {/* Minimal top bar */}
      <div className="flex items-center justify-between px-4 h-11 border-b flex-shrink-0" style={{ borderColor: "var(--border)" }}>
        <div className="flex items-center gap-3">
          {!sidebarOpen && (
            <button onClick={toggleSidebar} className="p-1 rounded" style={{ color: "var(--text-muted)" }}>
              <PanelLeft size={16} strokeWidth={1.5} />
            </button>
          )}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium" style={{ color: saved ? "var(--text-muted)" : "var(--warning)" }}>
              {saved ? "Saved" : "Unsaved"}
            </span>
            {settings.showWordCount && (
              <>
                <span className="text-[11px]" style={{ color: "var(--border-accent)" }}>·</span>
                <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  {wordCount} {wordCount === 1 ? "word" : "words"}
                </span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleSmartNote}
            disabled={generating}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors"
            style={{ background: generating ? "var(--bg-tertiary)" : "var(--accent-subtle)", color: "var(--accent)", borderRadius: "var(--radius)" }}
          >
            {generating ? <Loader2 size={13} strokeWidth={1.5} className="animate-spin" /> : <Wand2 size={13} strokeWidth={1.5} />}
            {generating ? "Working..." : "Smart Note"}
          </button>
          <button
            onClick={handleBuildStudyPack}
            disabled={buildingStudyPack}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors"
            style={{ background: buildingStudyPack ? "var(--bg-tertiary)" : "var(--accent-subtle)", color: "var(--accent)", borderRadius: "var(--radius)" }}
          >
            {buildingStudyPack ? <Loader2 size={13} strokeWidth={1.5} className="animate-spin" /> : <GraduationCap size={13} strokeWidth={1.5} />}
            {buildingStudyPack ? "Building..." : "Study Pack"}
          </button>
          <div className="flex items-center overflow-hidden" style={{ border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
            <button
              onClick={() => setEditorMode("edit")}
              className="px-2.5 py-1 text-[11px] font-medium"
              style={{
                background: editorMode === "edit" ? "var(--accent-subtle)" : "transparent",
                color: editorMode === "edit" ? "var(--accent)" : "var(--text-secondary)",
              }}
            >
              Edit
            </button>
            <button
              onClick={() => setEditorMode("preview")}
              className="px-2.5 py-1 text-[11px] font-medium"
              style={{
                background: editorMode === "preview" ? "var(--accent-subtle)" : "transparent",
                color: editorMode === "preview" ? "var(--accent)" : "var(--text-secondary)",
              }}
            >
              Preview
            </button>
          </div>
          <button
            onClick={() => void createDrawingForNote()}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors"
            style={{ background: "var(--accent-subtle)", color: "var(--accent)", borderRadius: "var(--radius)" }}
          >
            <PenTool size={13} strokeWidth={1.5} /> Draw
          </button>
          <button
            onClick={() => setShowPdfModal(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors"
            style={{ background: "var(--accent-subtle)", color: "var(--accent)", borderRadius: "var(--radius)" }}
          >
            <FileText size={13} strokeWidth={1.5} /> Embed PDF
          </button>
          <button
            onClick={() => setShowClipModal(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors"
            style={{ background: "var(--accent-subtle)", color: "var(--accent)", borderRadius: "var(--radius)" }}
          >
            <Globe size={13} strokeWidth={1.5} /> Clip Web
          </button>
          <button
            onClick={() => void openHistoryModal()}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors"
            style={{ background: "var(--accent-subtle)", color: "var(--accent)", borderRadius: "var(--radius)" }}
          >
            <History size={13} strokeWidth={1.5} /> History
          </button>
          {/* Templates dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowTemplates(s => !s)}
              title="Note Templates"
              className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors"
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  color: 'var(--text-secondary)'
                }}
            >
              Template
            </button>
            {showTemplates && (
              <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 100,
                            background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                            borderRadius: 8, padding: 8, minWidth: 160, boxShadow: '0 4px 16px rgba(0,0,0,0.2)' }}>
                {Object.keys(NOTE_TEMPLATES).map(key => (
                  <div key={key} onClick={() => insertTemplate(key)}
                    style={{ padding: '6px 10px', cursor: 'pointer', borderRadius: 4, fontSize: 13,
                             textTransform: 'capitalize', color: 'var(--text-primary)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    {key}
                  </div>
                ))}
              </div>
            )}
          </div>
          {/* Export dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowExportMenu((v) => !v)}
              className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors"
              style={{ background: "var(--accent-subtle)", color: "var(--accent)", borderRadius: "var(--radius)" }}
            >
              <Download size={13} strokeWidth={1.5} /> Export
            </button>
            {showExportMenu && (
              <div
                className="absolute right-0 top-full mt-1 z-50 overflow-hidden"
                style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-accent)", borderRadius: "var(--radius)", minWidth: 120 }}
              >
                <button
                  onClick={() => handleExport("md")}
                  className="w-full text-left px-3 py-2 text-[12px] transition-colors flex items-center gap-2"
                  style={{ color: "var(--text-primary)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "var(--bg-tertiary)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                >
                  <FileText size={12} strokeWidth={1.5} /> Markdown (.md)
                </button>
                <button
                  onClick={() => handleExport("json")}
                  className="w-full text-left px-3 py-2 text-[12px] transition-colors flex items-center gap-2"
                  style={{ color: "var(--text-primary)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "var(--bg-tertiary)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                >
                  <FileText size={12} strokeWidth={1.5} /> JSON
                </button>
              </div>
            )}
          </div>
          <button
            onClick={handleDelete}
            className="p-1.5 rounded transition-colors"
            style={{ color: "var(--text-muted)" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--error)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--text-muted)"; }}
          >
            <Trash2 size={14} strokeWidth={1.5} />
          </button>
          {!agentPanelOpen && (
            <button onClick={toggleAgentPanel} className="p-1 rounded" style={{ color: "var(--text-muted)" }}>
              <PanelRight size={16} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* Editor area */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto relative"
        onMouseUp={handleSelect}
        onClick={() => { if (showExportMenu) setShowExportMenu(false); if (showTemplates) setShowTemplates(false); }}
      >
        {/* Floating toolbar */}
        {showFloatingBar && (
          <div
            className="absolute z-50 flex flex-col items-center gap-1 px-1.5 py-1.5 border shadow-lg fade-in"
            style={{
              left: floatingPos.x,
              top: floatingPos.y,
              transform: "translateX(-50%)",
              background: "var(--bg-elevated)",
              borderColor: "var(--border-accent)",
              borderRadius: "var(--radius)",
            }}
          >
            {/* Formatting row */}
            <div className="flex items-center gap-0.5">
              {[
                { icon: Bold, action: "bold" as const, title: "Bold (**text**)" },
                { icon: Italic, action: "italic" as const, title: "Italic (*text*)" },
                { icon: Strikethrough, action: "strike" as const, title: "Strikethrough (~~text~~)" },
                { icon: Highlighter, action: "highlight" as const, title: "Highlight (==text==)" },
                { icon: Link, action: "link" as const, title: "Link [text](url)" },
              ].map(({ icon: Icon, action, title }) => (
                <button
                  key={action}
                  title={title}
                  onClick={() => handleToolbarAction(action)}
                  className="p-1.5 rounded transition-colors"
                  style={{ color: "var(--text-secondary)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "var(--bg-tertiary)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                >
                  <Icon size={14} strokeWidth={1.5} />
                </button>
              ))}
              <button
                onClick={() => wrapSelection('!!', '!!')}
                title="Agent Flag (!!text!!)"
                style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: 4,
                         color: '#7C3AED', cursor: 'pointer', padding: '4px 8px', fontSize: 12 }}
              >
                ⚡
              </button>
            </div>
            {/* Divider */}
            <div className="w-full h-px" style={{ background: "var(--border)" }} />
            {/* AI actions row */}
            <div className="flex items-center gap-0.5">
              {AI_ACTIONS.map((a) => (
                <button
                  key={a.type}
                  title={a.label}
                  onClick={() => void handleAiAction(a.type)}
                  disabled={aiLoading !== null}
                  className="flex items-center gap-1 px-2 py-1 rounded transition-colors text-[10px] font-medium"
                  style={{
                    color: aiLoading === a.type ? "var(--accent)" : "var(--text-secondary)",
                    background: aiLoading === a.type ? "var(--accent-subtle)" : "transparent",
                  }}
                  onMouseEnter={(e) => { if (aiLoading === null) e.currentTarget.style.background = "var(--bg-tertiary)"; }}
                  onMouseLeave={(e) => { if (aiLoading === null) e.currentTarget.style.background = "transparent"; }}
                >
                  {aiLoading === a.type ? (
                    <Loader2 size={11} strokeWidth={1.5} className="animate-spin" />
                  ) : (
                    <Sparkles size={11} strokeWidth={1.5} />
                  )}
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="w-full max-w-screen-xl mx-auto flex flex-col h-full" style={{ padding: "48px 48px 120px" }}>
          {/* Title */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled"
            className="w-full bg-transparent outline-none border-none mb-2"
            style={{
              color: "var(--text-primary)",
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: "-0.02em",
              lineHeight: 1.2,
            }}
          />

          {/* Content */}
          {editorMode === "edit" ? (
            <textarea
              ref={editorRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => { handleEditorKeyDown(e); handleCogKeyDown(e); }}
              onSelect={handleSelect}
              onKeyUp={updateSelectionRange}
              onMouseDown={() => setShowFloatingBar(false)}
              placeholder="Start typing, or drop a file anywhere... (type /draw and Enter to add a diagram)"
              className="w-full bg-transparent outline-none border-none resize-none"
              style={{
                color: "var(--text-primary)",
                fontSize: settings.editorFontSize,
                fontFamily: "var(--font-mono)",
                lineHeight: 1.7,
                minHeight: "60vh",
              }}
            />
          ) : (
            <div
              className="w-full note-content markdown-preview"
              style={{
                color: "var(--text-primary)",
                fontSize: settings.editorFontSize,
                lineHeight: 1.7,
                minHeight: "60vh",
              }}
            >
              <MDEditor.Markdown
                source={content || "_No content to preview yet._"}
                style={{
                  backgroundColor: "transparent",
                  color: "var(--text-primary)",
                  whiteSpace: "pre-wrap",
                }}
                remarkPlugins={[remarkMath]}
                rehypePlugins={[rehypeKatex]}
                components={{
                  code: ({ inline, className, children, ...props }: any) => {
                    const match = /language-(\w+)/.exec(className || "");
                    if (!inline && match && match[1] === "mermaid") {
                      return <MermaidPreview code={extractText(children).replace(/\n$/, "")} />;
                    }
                    return <code className={className} {...props}>{children}</code>;
                  }
                }}
              />
            </div>
          )}

          <div className="mt-8 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--text-muted)" }}>
                  Drawings
                </p>
                <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                  Type /draw and press Enter, or use the Draw button.
                </p>
              </div>
              <button
                onClick={() => void createDrawingForNote()}
                className="flex items-center gap-1.5 px-3 py-2 rounded text-[12px] font-medium"
                style={{ background: "var(--bg-secondary)", color: "var(--text-primary)", border: "1px solid var(--border)" }}
              >
                <Shapes size={14} strokeWidth={1.5} />
                New diagram
              </button>
            </div>

            {noteDrawings.length === 0 && (
              <div className="px-4 py-4 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <p className="text-[12px] font-medium" style={{ color: "var(--text-primary)" }}>No diagrams linked yet</p>
                <p className="text-[12px] mt-1" style={{ color: "var(--text-secondary)" }}>
                  Add a labelled diagram, mind map, flowchart, or timeline directly to this note.
                </p>
              </div>
            )}

            {noteDrawings.map((drawing) => (
              <div key={drawing.id} className="p-3 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium truncate" style={{ color: "var(--text-primary)" }}>
                      {drawing.title}
                    </p>
                    <p className="text-[11px] mt-1" style={{ color: "var(--text-muted)" }}>
                      {(drawing.detected_type || "freeform").replace("_", " ")} · {drawing.related_note_ids.length} related notes
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => setEditingDrawingId(drawing.id)} className="text-[11px] font-medium" style={{ color: "var(--accent)" }}>Open</button>
                    <button onClick={() => void handleGenerateDrawingQuiz(drawing.id)} className="text-[11px] font-medium" style={{ color: "var(--accent)" }}>Quiz</button>
                    <button onClick={() => void handleConvertDrawingToNote(drawing.id)} className="text-[11px] font-medium" style={{ color: "var(--accent)" }}>Convert</button>
                    <button onClick={() => void handleDeleteDrawing(drawing.id)} className="text-[11px] font-medium" style={{ color: "var(--error)" }}>Remove</button>
                  </div>
                </div>
                {drawing.svg_cache ? (
                  <button
                    onClick={() => setEditingDrawingId(drawing.id)}
                    className="w-full mt-3 p-3 rounded-lg overflow-hidden text-left"
                    style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}
                  >
                    <div className="w-full max-h-56 overflow-hidden [&_svg]:w-full [&_svg]:h-auto" dangerouslySetInnerHTML={{ __html: drawing.svg_cache }} />
                  </button>
                ) : (
                  <button
                    onClick={() => setEditingDrawingId(drawing.id)}
                    className="w-full mt-3 px-4 py-6 rounded-lg text-[12px]"
                    style={{ background: "var(--bg-tertiary)", border: "1px dashed var(--border-accent)", color: "var(--text-muted)" }}
                  >
                    Open canvas to start drawing
                  </button>
                )}
                {drawing.enhanced_description ? (
                  <div className="mt-3 flex items-start gap-2 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                    <Sparkles size={13} strokeWidth={1.5} className="mt-0.5 flex-shrink-0" style={{ color: "var(--accent)" }} />
                    <p>{drawing.enhanced_description}</p>
                  </div>
                ) : drawing.description ? (
                  <div className="mt-3 flex items-start gap-2 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                    <Sparkles size={13} strokeWidth={1.5} className="mt-0.5 flex-shrink-0" style={{ color: "var(--accent)" }} />
                    <p>{drawing.description}</p>
                  </div>
                ) : null}

                {drawing.missing_concepts && drawing.missing_concepts.length > 0 && (
                  <div className="mt-3">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <CircleAlert size={12} style={{ color: "var(--warning)" }} />
                      <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Missing Concepts</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {drawing.missing_concepts.map((concept, i) => (
                        <span key={i} className="px-2 py-0.5 rounded text-[10px]" style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-secondary)" }}>
                          {concept}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {drawing.study_tips && drawing.study_tips.length > 0 && (
                  <div className="mt-3">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Lightbulb size={12} style={{ color: "var(--accent)" }} />
                      <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Study Tips</span>
                    </div>
                    <ul className="space-y-1">
                      {drawing.study_tips.map((tip, i) => (
                        <li key={i} className="text-[11px] leading-relaxed flex items-start gap-2" style={{ color: "var(--text-secondary)" }}>
                          <span className="mt-1.5 w-1 h-1 rounded-full flex-shrink-0" style={{ background: "var(--accent)" }} />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}

            {/* Render Embedded PDFs */}
            {embeddedPdfIds.length > 0 && (
              <div className="mt-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] mb-2" style={{ color: "var(--text-muted)" }}>
                  Embedded Documents
                </p>
                {embeddedPdfIds.map(pdfId => (
                  <div key={pdfId} className="mb-4 relative group">
                    <PdfViewer documentId={pdfId} />
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                       <button
                         onClick={async () => {
                           if (!activeNoteId) return;
                           setAnalyzingPdfId(pdfId);
                           try {
                             const doc = documents.find(d => d.id === pdfId);
                             pushAgentMessage({
                               id: crypto.randomUUID(), type: "info",
                               text: `Analyzing document...`,
                               timestamp: new Date().toISOString()
                             });
                             const res = await analyzeDocument(pdfId);
                             if (res.note?.content) {
                               const newContent = content + `\n\n---\n**PDF Analysis:**\n${res.note.content}`;
                               setContent(newContent);
                               pushAgentMessage({
                                 id: crypto.randomUUID(), type: "success",
                                 text: `Analysis appended to note.`,
                                 timestamp: new Date().toISOString()
                               });
                             } else {
                               pushAgentMessage({
                                 id: crypto.randomUUID(), type: "info", text: "No content extracted in analysis.", timestamp: new Date().toISOString()
                               });
                             }
                           } catch (err: unknown) {
                             pushAgentMessage({
                               id: crypto.randomUUID(), type: "error",
                               text: `Analysis failed: ${err instanceof Error ? err.message : String(err)}`,
                               timestamp: new Date().toISOString()
                             });
                           } finally {
                             setAnalyzingPdfId(null);
                           }
                         }}
                         disabled={analyzingPdfId === pdfId}
                         className="px-3 py-1.5 rounded text-[11px] font-medium shadow-md flex items-center gap-1.5"
                         style={{ background: "var(--accent)", color: "white" }}
                       >
                         {analyzingPdfId === pdfId ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                         {analyzingPdfId === pdfId ? "Analyzing..." : "Re-analyze"}
                       </button>
                       <button
                         onClick={() => {
                           setContent(prev => prev.replace(new RegExp(`\\[\\[pdf:${pdfId}\\]\\]\\s*`, "g"), ""));
                         }}
                         className="px-3 py-1.5 rounded text-[11px] font-medium shadow-md flex items-center gap-1.5"
                         style={{ background: "var(--error)", color: "white" }}
                       >
                         <Trash2 size={12} /> Remove
                       </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom metadata bar */}
      <div className="flex-shrink-0 border-t" style={{ borderColor: "var(--border)" }}>
        {/* Folder row */}
        <div className="flex items-center gap-2 px-6 py-1.5 border-b" style={{ borderColor: "var(--border)" }}>
          <Folder size={12} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />
          <input
            type="text"
            list="folder-list"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            placeholder="No folder — type to assign (e.g. Biology)"
            className="bg-transparent outline-none border-none flex-1"
            style={{ color: "var(--text-primary)", fontSize: 11, minWidth: 0 }}
          />
          <datalist id="folder-list">
            {allFolders.map((f) => <option key={f} value={f} />)}
          </datalist>
        </div>
        {/* Tags row */}
        <div className="flex items-center gap-2 px-6 py-2">
          <Tag size={12} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />
          {note.tags.length > 0 ? (
            note.tags.map((t) => (
              <span key={t} className="backlink-pill">{t}</span>
            ))
          ) : (
            <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>Tags will be auto-generated</span>
          )}
        </div>
      </div>

      {editingDrawing && (
        <DrawingCanvas
          drawing={editingDrawing}
          onClose={() => setEditingDrawingId(null)}
          onPersist={handlePersistDrawing}
        />
      )}

      {showClipModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-accent)", borderRadius: 12, padding: 24, width: 440, boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Globe size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                <span className="text-[14px] font-semibold" style={{ color: "var(--text-primary)" }}>Clip Webpage</span>
              </div>
              <button onClick={() => { setShowClipModal(false); setClipUrl(""); }} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
            <input
              autoFocus
              type="url"
              placeholder="https://example.com/article"
              value={clipUrl}
              onChange={(e) => setClipUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void handleWebClip(); if (e.key === "Escape") { setShowClipModal(false); setClipUrl(""); } }}
              className="w-full px-3 py-2 text-[13px] outline-none mb-4"
              style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)" }}
            />
            <div className="flex gap-3">
              <button
                onClick={() => void handleWebClip()}
                disabled={clipping || !clipUrl.trim()}
                className="flex-1 py-2 text-[13px] font-semibold rounded disabled:opacity-40"
                style={{ background: "var(--accent)", color: "white" }}
              >
                {clipping ? "Clipping..." : "Clip & Append to Note"}
              </button>
              <button
                onClick={() => { setShowClipModal(false); setClipUrl(""); }}
                className="px-4 py-2 text-[13px] font-medium rounded"
                style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showPdfModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-accent)", borderRadius: 12, padding: 24, width: 440, boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                <span className="text-[14px] font-semibold" style={{ color: "var(--text-primary)" }}>Embed PDF</span>
              </div>
              <button onClick={() => setShowPdfModal(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
            
            <div className="max-h-60 overflow-y-auto mb-4 border rounded p-2" style={{ borderColor: 'var(--border)' }}>
              {documents.filter(d => d.content_type?.includes('pdf')).length === 0 ? (
                <p className="text-[12px] text-center py-4" style={{ color: "var(--text-muted)" }}>No PDFs uploaded yet. Upload one below.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {documents.filter(d => d.content_type?.includes('pdf')).map(doc => (
                    <button
                      key={doc.id}
                      onClick={() => {
                        insertTextAtCursor(`[[pdf:${doc.id}]]\n`);
                        setShowPdfModal(false);
                      }}
                      className="text-left px-3 py-2 text-[12px] rounded hover:bg-[var(--bg-tertiary)] flex items-center justify-between cursor-pointer"
                      style={{ color: "var(--text-primary)", border: "1px solid var(--border)" }}
                    >
                      <span className="truncate flex-1 font-semibold">{doc.filename}</span>
                      <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>{new Date(doc.created_at).toLocaleDateString()}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t flex flex-col items-center" style={{ borderColor: 'var(--border)' }}>
              <label className="w-full text-center py-2 text-[13px] font-semibold rounded cursor-pointer transition-opacity text-white" style={{ background: "var(--accent)", opacity: pdfUploading ? 0.6 : 1 }}>
                {pdfUploading ? "Uploading..." : "Upload New PDF"}
                <input 
                  type="file" 
                  accept=".pdf" 
                  className="hidden" 
                  disabled={pdfUploading}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setPdfUploading(true);
                    try {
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
                      insertTextAtCursor(`[[pdf:${res.document_id}]]\n`);
                      setShowPdfModal(false);
                      pushAgentMessage({ id: crypto.randomUUID(), type: "success", text: `Uploaded and embedded ${file.name}`, timestamp: new Date().toISOString() });
                    } catch (err: unknown) {
                      pushAgentMessage({ id: crypto.randomUUID(), type: "error", text: `Upload failed: ${err instanceof Error ? err.message : String(err)}`, timestamp: new Date().toISOString() });
                    } finally {
                      setPdfUploading(false);
                    }
                  }} 
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {showHistoryModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-accent)", borderRadius: 12, padding: 24, width: 520, maxHeight: "75vh", overflowY: "auto", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-[14px] font-semibold" style={{ color: "var(--text-primary)" }}>Version History</div>
                <div className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>Restore a previous snapshot of this note.</div>
              </div>
              <button onClick={() => setShowHistoryModal(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
            {loadingHistory ? (
              <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>Loading history...</p>
            ) : noteVersions.length === 0 ? (
              <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>No saved versions yet.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {noteVersions.map((version) => (
                  <div key={version.id} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg"
                    style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)" }}>
                    <div>
                      <div className="text-[12px] font-medium" style={{ color: "var(--text-primary)" }}>
                        {new Date(version.created_at).toLocaleString()}
                      </div>
                      <div className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                        Snapshot {version.id.slice(0, 8)}
                      </div>
                    </div>
                    <button
                      onClick={() => void handleRestoreVersion(version.id)}
                      disabled={restoringVersionId === version.id}
                      className="px-3 py-1.5 rounded text-[11px] font-medium"
                      style={{ background: "var(--accent-subtle)", color: "var(--accent)", opacity: restoringVersionId === version.id ? 0.6 : 1 }}
                    >
                      {restoringVersionId === version.id ? "Restoring..." : "Restore"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
