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
        node.vx += (w / 2 - node.x) * 0.001;
        node.vy += (h / 2 - node.y) * 0.001;
        node.vx *= 0.9;
        node.vy *= 0.9;
        node.x += node.vx;
        node.y += node.vy;
      }

      // Draw
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#0A0A0A";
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
          : "#2A2A2A";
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
          : "#3A3A3A";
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

        // Label on hover
        if (isHover) {
          ctx.fillStyle = "#E8E8E8";
          ctx.font = "12px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(node.title.length > 30 ? node.title.slice(0, 27) + "…" : node.title, node.x, node.y - r - 10);
          ctx.fillStyle = "#555";
          ctx.font = "10px Inter, sans-serif";
          ctx.fillText(`${node.connections} connections · ${node.kind}`, node.x, node.y - r - 24);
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
    if (hoveredNodeRef.current) return; // don't start pan drag if hovering a node
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: panRef.current.x,
      startPanY: panRef.current.y,
      hasMoved: false,
    };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
    const drag = dragRef.current;
    if (drag.active) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        drag.hasMoved = true;
      }
      panRef.current = { x: drag.startPanX + dx, y: drag.startPanY + dy };
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    dragRef.current.active = false;
  }, []);

  const handleCanvasClick = useCallback(() => {
    if (dragRef.current.hasMoved) {
      dragRef.current.hasMoved = false;
      return; // was a drag, not a click
    }
    const hovered = hoveredNodeRef.current;
    if (hovered) {
      if (selectedNode?.id === hovered.id) {
        const targetId = hovered.kind === "drawing" ? hovered.linkedNoteId : hovered.id;
        if (targetId) {
          setActiveNoteId(targetId);
          setActiveView("editor");
        }
      } else {
        setSelectedNode(hovered);
      }
    } else {
      setSelectedNode(null);
    }
  }, [selectedNode, setActiveNoteId, setActiveView]);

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
          <span className="text-[13px] font-semibold">Knowledge Graph</span>
          <span className="text-[11px] ml-2" style={{ color: "var(--text-muted)" }}>
            {(snapshot?.nodes.length || 0)} nodes · {(snapshot?.edges.length || 0)} connections
          </span>
        </div>
        <div className="flex items-center gap-1">
          <select 
            value={edgeFilter} 
            onChange={(e) => setEdgeFilter(e.target.value as "all" | "explicit")}
            className="mr-3 px-2 py-1 rounded text-[11px] bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-secondary)] outline-none cursor-pointer"
          >
            <option value="all">All Links</option>
            <option value="explicit">Explicit Only</option>
          </select>
          <span className="text-[10px] mr-1" style={{ color: "var(--text-muted)" }}>Scroll to zoom · drag to pan</span>
          <button onClick={() => setZoom((z) => Math.max(0.2, z - 0.2))}
            className="p-1.5 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
            <ZoomOut size={14} strokeWidth={1.5} />
          </button>
          <span className="text-[11px] w-10 text-center" style={{ color: "var(--text-muted)" }}>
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
            style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border)',
                     background: showGapPanel ? 'var(--accent-subtle)' : 'var(--bg-tertiary)',
                     color: showGapPanel ? 'var(--accent)' : 'var(--text-secondary)',
                     fontSize: 12, cursor: 'pointer' }}>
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
          onMouseMove={handleMouseMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          className="w-full h-full"
          style={{ cursor: hoveredNodeRef.current ? "pointer" : dragRef.current.active ? "grabbing" : "grab" }}
        />

        {snapshot && (
          <div className="absolute top-4 left-4 px-3 py-2 rounded-lg text-[11px]" style={{ background: "rgba(20,20,20,0.92)", border: "1px solid var(--border)", color: "var(--text-secondary)" }}>
            <div>{snapshot.summary.orphans} orphan nodes</div>
            <div>{snapshot.summary.contradictions} contradictions flagged</div>
          </div>
        )}

        {(snapshot?.nodes.length || 0) === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <CircleDot size={32} strokeWidth={1} style={{ color: "var(--text-muted)" }} className="mx-auto mb-3 opacity-30" />
              <p className="text-[13px]" style={{ color: "var(--text-muted)" }}>
                Create notes to see your knowledge graph
              </p>
              <p className="text-[11px] mt-1" style={{ color: "var(--text-muted)" }}>
                Scroll to zoom · drag to pan
              </p>
            </div>
          </div>
        )}

        {/* Selected node preview */}
        {selectedNode && (
          <div className="absolute bottom-4 right-4 w-64 rounded p-4"
            style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
            <p className="text-[13px] font-semibold mb-1">{selectedNode.title}</p>
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              {selectedNode.connections} connections · {selectedNode.kind}
            </p>
            {selectedNode.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {selectedNode.tags.map((t) => (
                  <span key={t} className="backlink-pill">{t}</span>
                ))}
              </div>
            )}
            <button
              onClick={() => { setActiveNoteId(selectedNode.kind === "drawing" ? selectedNode.linkedNoteId || null : selectedNode.id); setActiveView("editor"); }}
              className="mt-3 text-[12px] font-medium"
              style={{ color: "var(--accent)" }}
            >
              {selectedNode.kind === "drawing" ? "Open linked note →" : "Open note →"}
            </button>
          </div>
        )}

        {/* Gap analysis panel */}
        {showGapPanel && (
          <div style={{ position: 'absolute', right: 16, top: 60, width: 320, background: 'var(--bg-secondary)',
            border: '1px solid var(--border)', borderRadius: 10, padding: 16, zIndex: 100, boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }}>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 10, color: 'var(--text-primary)' }}>Syllabus Gap Analysis</div>
            <textarea
              value={syllabusText}
              onChange={e => setSyllabusText(e.target.value)}
              placeholder="Paste your syllabus or topic list here..."
              style={{ width: '100%', minHeight: 80, padding: 8, borderRadius: 6, border: '1px solid var(--border)',
                       background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: 13, resize: 'vertical', marginBottom: 8, boxSizing: 'border-box' }}
            />
            <button onClick={runGapAnalysis} disabled={gapLoading || !syllabusText}
              style={{ width: '100%', padding: '8px 0', borderRadius: 6, background: 'var(--accent)', border: 'none',
                       color: 'white', fontSize: 13, fontWeight: 600, cursor: 'pointer', marginBottom: 10 }}>
              {gapLoading ? 'Analysing...' : 'Analyse'}
            </button>
            {gapResults.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 250, overflowY: 'auto' }}>
                {gapResults.map((r: any, i: number) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 6px',
                    borderRadius: 4, background: 'var(--bg-tertiary)' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                      background: r.status === 'strong' ? '#10B981' : r.status === 'weak' ? '#F59E0B' : '#EF4444' }} />
                    <span style={{ fontSize: 12, color: 'var(--text-primary)', flex: 1 }}>{r.topic}</span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{r.status}</span>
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
