"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { useMemo, useState } from "react";
import { Loader2, Save, X } from "lucide-react";
import type { Drawing } from "@/lib/types";
import "@excalidraw/excalidraw/index.css";

const Excalidraw = dynamic(
  () => import("@excalidraw/excalidraw").then((mod) => mod.Excalidraw as ComponentType<Record<string, unknown>>),
  {
    ssr: false,
    loading: () => (
      <div className="h-full flex items-center justify-center text-sm" style={{ color: "var(--text-muted)" }}>
        Loading canvas...
      </div>
    ),
  }
);

interface DrawingCanvasProps {
  drawing: Drawing;
  onClose: () => void;
  onPersist: (drawing: Drawing) => Promise<void>;
}

type DrawingApi = {
  getSceneElements: () => unknown[];
  getAppState: () => Record<string, unknown>;
  getFiles?: () => Record<string, unknown>;
};

export default function DrawingCanvas({ drawing, onClose, onPersist }: DrawingCanvasProps) {
  const [api, setApi] = useState<DrawingApi | null>(null);
  const [saving, setSaving] = useState(false);

  const sanitizeAppState = (state: Record<string, unknown>) => {
    // collaborators and userToFollow are transient and cause crash if serialized as {}
    const { collaborators, userToFollow, ...rest } = state;
    return rest;
  };

  const initialData = useMemo(
    () => ({
      elements: (drawing.scene_json?.elements as unknown[]) || [],
      appState: {
        theme: "dark",
        viewBackgroundColor: "#0A0A0A",
        ...sanitizeAppState(drawing.scene_json?.appState as Record<string, unknown> || {}),
      },
      files: (drawing.scene_json?.files as Record<string, unknown>) || {},
    }),
    [drawing.scene_json]
  );

  const handleSave = async () => {
    if (!api) return;
    setSaving(true);
    try {
      const excalidrawModule = await import("@excalidraw/excalidraw");
      const elements = api.getSceneElements();
      const appState = sanitizeAppState(api.getAppState());
      const files = api.getFiles?.() || {};
      const svg = await excalidrawModule.exportToSvg({
        elements,
        appState: { ...appState, exportBackground: false },
        files,
      });

      await onPersist({
        ...drawing,
        scene_json: { elements, appState, files },
        svg_cache: svg.outerHTML,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "rgba(0, 0, 0, 0.6)" }}>
      <div className="flex items-center justify-between px-4 h-12 flex-shrink-0" style={{ background: "var(--bg-secondary)", borderBottom: "1px solid var(--border)" }}>
        <div>
          <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>{drawing.title}</p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>Excalidraw canvas</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 px-3 py-2 rounded text-xs font-medium"
            style={{ background: "var(--accent)", color: "white" }}
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? "Saving..." : "Save drawing"}
          </button>
          <button onClick={onClose} className="p-2 rounded" style={{ color: "var(--text-muted)" }}>
            <X size={16} />
          </button>
        </div>
      </div>
      <div className="flex-1" style={{ background: "#0A0A0A" }}>
        <Excalidraw
          key={drawing.id}
          initialData={initialData}
          theme="dark"
          excalidrawAPI={(instance: unknown) => setApi(instance as DrawingApi)}
        />
      </div>
    </div>
  );
}
