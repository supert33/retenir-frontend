"use client";

import { useCallback, useEffect, useState } from "react";
import { UploadCloud } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { extractText, saveNote, transcribeAudio } from "@/lib/api";
import { runStudyPackPipeline } from "@/lib/studyPack";
import type { Note } from "@/lib/types";

const AUDIO_EXTENSIONS = ["mp3", "m4a", "wav", "ogg", "flac", "webm"];
const VIDEO_EXTENSIONS = ["mp4", "mov", "avi", "mkv"];
const TEXT_EXTENSIONS = ["txt", "md", "markdown"];
const DOCUMENT_EXTENSIONS = ["pdf", "pptx", "docx", "doc", "ppt"];
const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif", "bmp"];
const CSV_EXTENSIONS = ["csv"];
const ALL_SUPPORTED = [
  ...AUDIO_EXTENSIONS,
  ...VIDEO_EXTENSIONS,
  ...TEXT_EXTENSIONS,
  ...DOCUMENT_EXTENSIONS,
  ...IMAGE_EXTENSIONS,
  ...CSV_EXTENSIONS,
];

export default function GlobalDropzone() {
  const [dragDepth, setDragDepth] = useState(0);
  const pushAgentMessage = useAppStore((s) => s.pushAgentMessage);
  const addNote = useAppStore((s) => s.addNote);
  const addDocument = useAppStore((s) => s.addDocument);
  const setActiveNoteId = useAppStore((s) => s.setActiveNoteId);
  const setActiveView = useAppStore((s) => s.setActiveView);
  const setPipelineSteps = useAppStore((s) => s.setPipelineSteps);
  const upsertStudySession = useAppStore((s) => s.upsertStudySession);
  const addPipelineOutput = useAppStore((s) => s.addPipelineOutput);

  const processFile = useCallback(async (file: File) => {
    pushAgentMessage({
      id: crypto.randomUUID(),
      type: "info",
      text: `Processing ${file.name}...`,
      timestamp: new Date().toISOString(),
    });

    const { content, documentId } = await extractContent(file);
    if (!content.trim()) {
      throw new Error("No content could be extracted from this file");
    }

    if (documentId) {
      addDocument({
        id: documentId,
        user_id: "",
        filename: file.name,
        content_type: file.type || "application/pdf",
        size_bytes: file.size,
        storage_path: "",
        created_at: new Date().toISOString()
      });
    }

    const noteId = crypto.randomUUID();
    const note: Note = {
      id: noteId,
      title: file.name.replace(/\.[^.]+$/, ""),
      content,
      tags: inferTags(file),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      agent_status: "processing",
      word_count: content.split(/\s+/).filter(Boolean).length,
    };

    addNote(note);
    await saveNote(note).catch(() => {});

    return { noteId };
  }, [addNote, pushAgentMessage, addDocument]);

  const handleFiles = useCallback(async (files: File[]) => {
    // Process all files in parallel
    const results = await Promise.allSettled(files.map((file) => processFile(file)));

    // Navigate to the first successfully processed note
    const firstSuccess = results.find((r): r is PromiseFulfilledResult<{ noteId: string }> => r.status === "fulfilled");
    if (firstSuccess) {
      setActiveNoteId(firstSuccess.value.noteId);
      setActiveView("editor");
    }

    // Run study pack pipeline for each successfully processed note
    for (const result of results) {
      if (result.status === "fulfilled") {
        void runStudyPackPipeline({
          noteId: result.value.noteId,
          setPipelineSteps,
          pushAgentMessage,
          upsertStudySession,
          addPipelineOutput,
        }).catch((err: unknown) => {
          pushAgentMessage({ id: crypto.randomUUID(), type: "error", text: `Study pack failed: ${err instanceof Error ? err.message : String(err)}`, timestamp: new Date().toISOString() });
        });
      } else {
        const error = result.reason as Error;
        const message = error?.message || "Could not process file";
        pushAgentMessage({
          id: crypto.randomUUID(),
          type: "error",
          text: message,
          timestamp: new Date().toISOString(),
        });
      }
    }
  }, [addPipelineOutput, pushAgentMessage, processFile, setActiveNoteId, setActiveView, setPipelineSteps, upsertStudySession]);

  useEffect(() => {
    const onDragEnter = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      setDragDepth((value) => value + 1);
    };

    const onDragOver = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
    };

    const onDragLeave = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      setDragDepth((value) => Math.max(0, value - 1));
    };

    const onDrop = (event: DragEvent) => {
      if (!event.dataTransfer?.files?.length) return;
      event.preventDefault();
      setDragDepth(0);
      void handleFiles(Array.from(event.dataTransfer.files));
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);

    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [handleFiles]);

  if (dragDepth <= 0) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(10, 10, 10, 0.72)" }}>
      <div className="px-8 py-10 rounded-2xl text-center" style={{ background: "var(--bg-secondary)", border: "2px dashed var(--accent)" }}>
        <UploadCloud size={40} strokeWidth={1.4} className="mx-auto mb-4" style={{ color: "var(--accent)" }} />
        <p className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>Drop files anywhere</p>
        <p className="text-sm mt-2" style={{ color: "var(--text-secondary)" }}>
          PDF, PPTX, DOCX, TXT, MD, audio, video, images, and CSV. Multiple files processed in parallel.
        </p>
      </div>
    </div>
  );
}

async function extractContent(file: File): Promise<{ content: string; documentId?: string }> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";

  if (ext === "pdf") {
    const { uploadDocument } = await import("@/lib/api");
    const res = await uploadDocument(file);
    return { 
      content: res.extracted_text || `[[pdf:${res.document_id}]]\n\n(Waiting for analysis...)`, 
      documentId: res.document_id 
    };
  }

  if (DOCUMENT_EXTENSIONS.includes(ext) || IMAGE_EXTENSIONS.includes(ext)) {
    const response = await extractText(file);
    return { content: response.text || "" };
  }

  if (TEXT_EXTENSIONS.includes(ext)) {
    return { content: await file.text() };
  }

  if (CSV_EXTENSIONS.includes(ext)) {
    const raw = await file.text();
    return { content: formatCsvAsNote(raw, file.name) };
  }

  if (AUDIO_EXTENSIONS.includes(ext) || VIDEO_EXTENSIONS.includes(ext)) {
    const response = await transcribeAudio(file, file.name);
    return { content: response.text || "" };
  }

  if (!ALL_SUPPORTED.includes(ext)) {
    throw new Error(`Unsupported file type: .${ext}`);
  }

  return { content: "" };
}

function formatCsvAsNote(csv: string, filename: string): string {
  const lines = csv.trim().split("\n").filter(Boolean);
  if (lines.length === 0) return "";

  const headers = parseCSVLine(lines[0]);
  const rows = lines.slice(1).map((line) => parseCSVLine(line));

  let result = `# ${filename.replace(/\.csv$/i, "")}\n\n`;
  result += `**Columns:** ${headers.join(", ")}\n`;
  result += `**Rows:** ${rows.length}\n\n`;

  if (rows.length <= 20) {
    result += `| ${headers.join(" | ")} |\n`;
    result += `| ${headers.map(() => "---").join(" | ")} |\n`;
    for (const row of rows) {
      result += `| ${headers.map((_, i) => (row[i] || "").replace(/\|/g, "\\|")).join(" | ")} |\n`;
    }
  } else {
    result += `*First 20 rows shown:*\n\n`;
    result += `| ${headers.join(" | ")} |\n`;
    result += `| ${headers.map(() => "---").join(" | ")} |\n`;
    for (const row of rows.slice(0, 20)) {
      result += `| ${headers.map((_, i) => (row[i] || "").replace(/\|/g, "\\|")).join(" | ")} |\n`;
    }
  }

  return result;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function inferTags(file: File): string[] {
  const ext = file.name.split(".").pop()?.toLowerCase() || "file";
  const tags = [ext, "imported"];

  if (IMAGE_EXTENSIONS.includes(ext)) tags.push("image", "ocr");
  if (VIDEO_EXTENSIONS.includes(ext)) tags.push("video", "transcribed");
  if (AUDIO_EXTENSIONS.includes(ext)) tags.push("audio", "transcribed");
  if (ext === "csv") tags.push("data");

  return [...new Set(tags)];
}
