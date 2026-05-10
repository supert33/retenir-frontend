"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { useAppStore } from "@/lib/store";
import { fetchGraphSnapshot, gapAnalysis as gapAnalysisApi } from "@/lib/api";
import type { GraphSnapshot } from "@/lib/types";
import {
  CircleDot,
  PanelLeft,
  PanelRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
} from "lucide-react";

interface GraphNode {
  id: string;
  title: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  connections: number;
  tags: string[];
  kind: "note" | "drawing";
  linkedNoteId?: string;
  is_bridge?: boolean;
}

interface GraphEdge {
  source: string;
  target: string;
  type?: string;
  confidence?: number;
}

export default function KnowledgeGraph() {
  const setActiveNoteId = useAppStore((s) => s.setActiveNoteId);
  const setActiveView = useAppStore((s) => s.setActiveView);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const agentPanelOpen = useAppStore((s) => s.agentPanelOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const toggleAgentPanel = useAppStore((s) => s.toggleAgentPanel);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredNodeRef = useRef<GraphNode | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [zoom, setZoom] = useState(1);
  const [snapshot, setSnapshot] = useState<GraphSnapshot | null>(null);
  const [showGapPanel, setShowGapPanel] = useState(false);
  const [syllabusText, setSyllabusText] = useState('');
  const [gapResults, setGapResults] = useState<any[]>([]);
  const [gapLoading, setGapLoading] = useState(false);
  const nodesRef = useRef<GraphNode[]>([]);
  const edgesRef = useRef<GraphEdge[]>([]);
  const animRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const panRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, startX: 0, startY: 0, startPanX: 0, startPanY: 0, hasMoved: false });
  const [edgeFilter, setEdgeFilter] = useState<"all" | "explicit">("all");
  // Node drag state
  const nodeDragRef = useRef<{ active: boolean; nodeId: string | null; offsetX: number; offsetY: number }>({ active: false, nodeId: null, offsetX: 0, offsetY: 0 });
  // Inline editing state
  const [editingNode, setEditingNode] = useState<GraphNode | null>(null);
  const [editText, setEditText] = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchGraphSnapshot()
      .then((data) => setSnapshot(data))
      .catch(() => setSnapshot({ nodes: [], edges: [], summary: { orphans: 0, contradictions: 0, clusters: [] } }));
  }, []);

  // Build graph data from backend snapshot
  useEffect(() => {
    const sourceNodes = snapshot?.nodes || [];
    const sourceEdges = snapshot?.edges || [];

    const graphNodes: GraphNode[] = sourceNodes.map((node, i) => {
      const angle = (2 * Math.PI * i) / Math.max(sourceNodes.length, 1);
      const radius = 150 + Math.random() * 110;
      return {
        id: node.id,
        title: node.title || "Untitled",
        x: 400 + Math.cos(angle) * radius,
        y: 300 + Math.sin(angle) * radius,
        vx: 0,
        vy: 0,
        connections: node.connections || 0,
        tags: node.tags,
        kind: node.kind,
        linkedNoteId: node.linked_note_id,
        is_bridge: (node as any).is_bridge,
      };
    });
    nodesRef.current = graphNodes;
    edgesRef.current = sourceEdges.map((edge) => ({
      source: edge.source,
      target: edge.target,
      type: edge.type,
      confidence: edge.confidence,
    }));
  }, [snapshot]);

  // Force-directed simulation + rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.parentElement?.clientWidth || 800;
      canvas.height = canvas.parentElement?.clientHeight || 600;
    };
    resize();
    window.addEventListener("resize", resize);

    const tick = () => {
      const nodes = nodesRef.current;
      const activeEdges = edgeFilter === "explicit" 
        ? edgesRef.current.filter((e) => e.type !== "related")
        : edgesRef.current;
      
      const w = canvas.width;
      const h = canvas.height;

      // Simple force simulation
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].x - nodes[i].x;
          const dy = nodes[j].y - nodes[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const repulsion = 5000 / (dist * dist);
          nodes[i].vx -= (dx / dist) * repulsion;
          nodes[i].vy -= (dy / dist) * repulsion;
          nodes[j].vx += (dx / dist) * repulsion;
          nodes[j].vy += (dy / dist) * repulsion;
        }
      }

      // Edge attraction (scaled by confidence)
      for (const edge of activeEdges) {
        const source = nodes.find((n) => n.id === edge.source);
        const target = nodes.find((n) => n.id === edge.target);
        if (!source || !target) continue;
        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const strength = 0.001 * (edge.confidence ?? 0.5);
        const attraction = (dist - 180) * strength;
        source.vx += (dx / dist) * attraction;
        source.vy += (dy / dist) * attraction;
        target.vx -= (dx / dist) * attraction;
        target.vy -= (dy / dist) * attraction;
      }

      // Center gravity
      for (const node of nodes) {
        // Skip physics for dragged node
        if (nodeDragRef.current.active && nodeDragRef.current.nodeId === node.id) continue;
        node.vx += (w / 2 - node.x) * 0.001;
        node.vy += (h / 2 - node.y) * 0.001;
        node.vx *= 0.9;
        node.vy *= 0.9;
        node.x += node.vx;
        node.y += node.vy;
      }

      // Draw
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#FAFAF8";
      ctx.fillRect(0, 0, w, h);

      const pan = panRef.current;

      ctx.save();
      ctx.translate(pan.x, pan.y);
      ctx.scale(zoom, zoom);

      const mx = (mouseRef.current.x - pan.x) / zoom;
      const my = (mouseRef.current.y - pan.y) / zoom;

      // Draw edges
      for (const edge of activeEdges) {
        const source = nodes.find((n) => n.id === edge.source);
        const target = nodes.find((n) => n.id === edge.target);
        if (!source || !target) continue;

        const isHovered = hoveredNodeRef.current && (hoveredNodeRef.current.id === source.id || hoveredNodeRef.current.id === target.id);
        const isContradiction = edge.type === "contradiction";

        ctx.beginPath();
        ctx.moveTo(source.x, source.y);
        ctx.lineTo(target.x, target.y);
        ctx.strokeStyle = isContradiction
          ? "#FF5555"
          : isHovered
          ? getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()
          : "#D4D4D4";
        const confidence = edge.confidence ?? 0.5;
        ctx.lineWidth = isHovered ? 1 + confidence : Math.max(0.3, 0.5 * confidence);
        if (isContradiction) ctx.setLineDash([4, 4]);
        else ctx.setLineDash([]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw nodes
      let newHovered: GraphNode | null = null;
      for (const node of nodes) {
        const r = 6 + node.connections * 3;
        const dist = Math.sqrt((mx - node.x) ** 2 + (my - node.y) ** 2);
        const isHover = dist < r + 5;
        const isSelected = selectedNode?.id === node.id;

        if (isHover) newHovered = node;

        // Glow for selected/hovered
        if (isSelected || isHover) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, r + 6, 0, Math.PI * 2);
          const gradient = ctx.createRadialGradient(node.x, node.y, r, node.x, node.y, r + 6);
          const accentColor = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
          gradient.addColorStop(0, accentColor + "60");
          gradient.addColorStop(1, "transparent");
          ctx.fillStyle = gradient;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isSelected || isHover
          ? getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()
          : node.kind === "drawing"
          ? "#8A6BFF"
          : "#C4C4C4";
        ctx.fill();

        // Bridge node ring
        if (node.is_bridge) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, r + 4, 0, Math.PI * 2);
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 2]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Always-visible label below node
        const label = node.title.length > 24 ? node.title.slice(0, 21) + "…" : node.title;
        ctx.fillStyle = isSelected || isHover ? "#1A1A1A" : "#888888";
        ctx.font = `${isHover || isSelected ? "600 " : ""}11px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(label, node.x, node.y + r + 16);

        // Extra info on hover
        if (isHover) {
          ctx.fillStyle = "#888";
          ctx.font = "10px Inter, sans-serif";
          ctx.fillText(`${node.connections} connections · ${node.kind}`, node.x, node.y - r - 12);
        }
      }

      ctx.restore();
      hoveredNodeRef.current = newHovered;

      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [zoom, selectedNode, snapshot, edgeFilter]);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY * -0.001;
    setZoom((z) => Math.max(0.2, Math.min(4, z + delta)));
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const hovered = hoveredNodeRef.current;
    if (hovered) {
      // Start dragging a node
      const pan = panRef.current;
      const mx = (mouseRef.current.x - pan.x) / zoom;
      const my = (mouseRef.current.y - pan.y) / zoom;
      nodeDragRef.current = { active: true, nodeId: hovered.id, offsetX: mx - hovered.x, offsetY: my - hovered.y };
      return;
    }
    // Start panning canvas
    dragRef.current = {
      active: true, startX: e.clientX, startY: e.clientY,
      startPanX: panRef.current.x, startPanY: panRef.current.y, hasMoved: false,
    };
  }, [zoom]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    // Node dragging
    if (nodeDragRef.current.active && nodeDragRef.current.nodeId) {
      const pan = panRef.current;
      const mx = (mouseRef.current.x - pan.x) / zoom;
      const my = (mouseRef.current.y - pan.y) / zoom;
      const node = nodesRef.current.find(n => n.id === nodeDragRef.current.nodeId);
      if (node) {
        node.x = mx - nodeDragRef.current.offsetX;
        node.y = my - nodeDragRef.current.offsetY;
        node.vx = 0;
        node.vy = 0;
      }
      return;
    }

    // Canvas panning
    const drag = dragRef.current;
    if (drag.active) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.hasMoved = true;
      panRef.current = { x: drag.startPanX + dx, y: drag.startPanY + dy };
    }
  }, [zoom]);

  const handleMouseUp = useCallback(() => {
    nodeDragRef.current = { active: false, nodeId: null, offsetX: 0, offsetY: 0 };
    dragRef.current.active = false;
  }, []);

  const handleCanvasClick = useCallback(() => {
    if (dragRef.current.hasMoved) {
      dragRef.current.hasMoved = false;
      return;
    }
    const hovered = hoveredNodeRef.current;
    if (hovered) {
      if (selectedNode?.id === hovered.id) {
        const targetId = hovered.kind === "drawing" ? hovered.linkedNoteId : hovered.id;
        if (targetId) { setActiveNoteId(targetId); setActiveView("editor"); }
      } else {
        setSelectedNode(hovered);
      }
    } else {
      setSelectedNode(null);
    }
  }, [selectedNode, setActiveNoteId, setActiveView]);

  const handleDoubleClick = useCallback(() => {
    const hovered = hoveredNodeRef.current;
    if (hovered) {
      setEditingNode(hovered);
      setEditText(hovered.title);
      setTimeout(() => editInputRef.current?.focus(), 50);
    }
  }, []);

  const commitEdit = useCallback(() => {
    if (editingNode && editText.trim()) {
      const node = nodesRef.current.find(n => n.id === editingNode.id);
      if (node) node.title = editText.trim();
      if (selectedNode?.id === editingNode.id) {
        setSelectedNode({ ...editingNode, title: editText.trim() });
      }
    }
    setEditingNode(null);
    setEditText("");
  }, [editingNode, editText, selectedNode]);

  const resetView = useCallback(() => {
    setZoom(1);
    panRef.current = { x: 0, y: 0 };
  }, []);

  const runGapAnalysis = async () => {
    if (!syllabusText) return;
    setGapLoading(true);
    try {
      const data = await gapAnalysisApi(syllabusText);
      setGapResults(data.coverage || []);
    } catch (e) {
      console.error('Gap analysis failed', e);
    } finally {
      setGapLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--bg-canvas)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-12 flex-shrink-0"
        style={{ background: "var(--bg-secondary)", borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2">
          {!sidebarOpen && (
            <button onClick={toggleSidebar} className="p-1 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
              <PanelLeft size={16} strokeWidth={1.5} />
            </button>
          )}
          <CircleDot size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
          <span className="text-base font-semibold">Knowledge Graph</span>
          <span className="text-base ml-2" style={{ color: "var(--text-muted)" }}>
            {(snapshot?.nodes.length || 0)} nodes · {(snapshot?.edges.length || 0)} connections
          </span>
        </div>
        <div className="flex items-center gap-1">
          <select 
            value={edgeFilter} 
            onChange={(e) => setEdgeFilter(e.target.value as "all" | "explicit")}
            className="mr-3 px-2 py-1 rounded text-base bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-secondary)] outline-none cursor-pointer"
          >
            <option value="all">All Links</option>
            <option value="explicit">Explicit Only</option>
          </select>
          <span className="hidden lg:inline text-micro font-display font-bold mr-1 whitespace-nowrap" style={{ color: "var(--text-muted)" }}>
            Drag nodes · scroll to zoom · pan · double-click to rename
          </span>
          <button onClick={() => setZoom((z) => Math.max(0.2, z - 0.2))}
            className="p-1.5 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
            <ZoomOut size={14} strokeWidth={1.5} />
          </button>
          <span className="text-base w-10 text-center" style={{ color: "var(--text-muted)" }}>
            {Math.round(zoom * 100)}%
          </span>
          <button onClick={() => setZoom((z) => Math.min(4, z + 0.2))}
            className="p-1.5 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
            <ZoomIn size={14} strokeWidth={1.5} />
          </button>
          <button onClick={resetView}
            className="p-1.5 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
            <Maximize2 size={14} strokeWidth={1.5} />
          </button>
          <button onClick={() => setShowGapPanel(s => !s)}
            className={`btn-${showGapPanel ? 'primary' : 'secondary'} py-1.5 px-3 text-xs`}
          >
            🗺 Gap Analysis
          </button>
          {!agentPanelOpen && (
            <button onClick={toggleAgentPanel} className="p-1 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
              <PanelRight size={16} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative overflow-hidden">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          onDoubleClick={handleDoubleClick}
          onMouseMove={handleMouseMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          className="w-full h-full"
          style={{ cursor: nodeDragRef.current.active ? "grabbing" : hoveredNodeRef.current ? "move" : dragRef.current.active ? "grabbing" : "grab" }}
        />

        {/* Inline editing overlay */}
        {editingNode && (() => {
          const pan = panRef.current;
          const r = 6 + editingNode.connections * 3;
          const screenX = editingNode.x * zoom + pan.x;
          const screenY = (editingNode.y + r + 8) * zoom + pan.y;
          return (
            <input
              ref={editInputRef}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onBlur={commitEdit}
              onKeyDown={(e) => { if (e.key === "Enter") commitEdit(); if (e.key === "Escape") { setEditingNode(null); setEditText(""); } }}
              className="absolute text-base px-2 py-1 rounded outline-none"
              style={{
                left: screenX - 80, top: screenY, width: 160,
                background: "var(--bg-secondary)", border: "2px solid var(--accent)",
                color: "var(--text-primary)", textAlign: "center", zIndex: 50,
                boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
              }}
            />
          );
        })()}

        {snapshot && (
          <div className="absolute top-4 left-4 p-3 rounded-xl surface-card backdrop-blur-md bg-[var(--bg-secondary)]/80 text-[12px] font-medium text-[var(--text-secondary)] pointer-events-none">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-1.5 h-1.5 rounded-full bg-[var(--warning)]" />
              {snapshot.summary.orphans} orphan nodes
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[var(--error)]" />
              {snapshot.summary.contradictions} contradictions flagged
            </div>
          </div>
        )}

        {(snapshot?.nodes.length || 0) === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <CircleDot size={32} strokeWidth={1} style={{ color: "var(--text-muted)" }} className="mx-auto mb-3 opacity-30" />
              <p className="text-base" style={{ color: "var(--text-muted)" }}>
                Create notes to see your knowledge graph
              </p>
              <p className="text-base mt-1" style={{ color: "var(--text-muted)" }}>
                Scroll to zoom · drag to pan
              </p>
            </div>
          </div>
        )}

        {/* Selected node preview */}
        {selectedNode && (
          <div className="absolute bottom-6 right-6 w-72 p-5 surface-elevated rounded-xl">
            <div className="flex items-start justify-between mb-2">
              <p className="text-[14px] font-bold tracking-tight text-[var(--text-primary)]">{selectedNode.title}</p>
              <div className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest bg-[var(--bg-tertiary)] text-[var(--text-muted)]">
                {selectedNode.kind}
              </div>
            </div>
            <p className="text-[12px] text-[var(--text-secondary)] mb-3">
              {selectedNode.connections} {selectedNode.connections === 1 ? 'connection' : 'connections'}
            </p>
            {selectedNode.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-4">
                {selectedNode.tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--accent-subtle)] text-[var(--accent)]">#{t}</span>
                ))}
              </div>
            )}
            <button
              onClick={() => { setActiveNoteId(selectedNode.kind === "drawing" ? selectedNode.linkedNoteId || null : selectedNode.id); setActiveView("editor"); }}
              className="btn-primary w-full py-2 text-[12px]"
            >
              {selectedNode.kind === "drawing" ? "Open Linked Note" : "Open Note"} →
            </button>
          </div>
        )}

        {/* Gap analysis panel */}
        {showGapPanel && (
          <div className="absolute top-16 right-6 w-80 p-5 surface-elevated rounded-xl z-10">
            <h3 className="text-[14px] font-bold tracking-tight text-[var(--text-primary)] mb-3">Syllabus Gap Analysis</h3>
            <textarea
              value={syllabusText}
              onChange={e => setSyllabusText(e.target.value)}
              placeholder="Paste your syllabus or topic list here..."
              className="w-full focus-ring min-h-[100px] mb-3 text-[13px]"
            />
            <button onClick={runGapAnalysis} disabled={gapLoading || !syllabusText}
              className="btn-primary w-full mb-4">
              {gapLoading ? 'Analyzing...' : 'Run Analysis'}
            </button>
            {gapResults.length > 0 && (
              <div className="flex flex-col gap-2 max-h-[250px] overflow-y-auto pr-1">
                {gapResults.map((r: any, i: number) => (
                  <div key={i} className="flex items-center gap-3 p-2 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-subtle)]">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${
                      r.status === 'strong' ? 'bg-[var(--success)]' : r.status === 'weak' ? 'bg-[var(--warning)]' : 'bg-[var(--error)]'
                    }`} />
                    <span className="text-[12px] font-medium text-[var(--text-primary)] flex-1 truncate">{r.topic}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] shrink-0">{r.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
