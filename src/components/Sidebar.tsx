"use client";

import { useState, useEffect, useRef } from "react";
import { useAppStore } from "@/lib/store";
import { saveNote, fetchGraphSnapshot } from "@/lib/api";
import {
  LayoutDashboard,
  FileText,
  Mic,
  GraduationCap,
  CircleDot,
  Calendar,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  Plus,
  Settings,
  Sparkles,
  FolderClosed,
  FolderOpen,
  FolderPlus,
  File,
  Search,
  PenLine,
  LogOut,
  User,
  CreditCard,
  Pencil,
  Trash2,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
  { id: "editor" as const, label: "Notes", icon: FileText },
  { id: "lecture" as const, label: "Capture", icon: Mic },
  { id: "quiz" as const, label: "Quiz", icon: GraduationCap },
  { id: "planner" as const, label: "Planner", icon: Calendar },
  { id: "graph" as const, label: "Graph", icon: CircleDot },
  { id: "essay" as const, label: "Writing", icon: PenLine },
];

function buildTree(notes: { id: string; title: string; folder?: string; agent_status?: string }[]) {
  const folders: Record<string, typeof notes> = {};
  const root: typeof notes = [];
  for (const n of notes) {
    if (n.folder) {
      if (!folders[n.folder]) folders[n.folder] = [];
      folders[n.folder].push(n);
    } else {
      root.push(n);
    }
  }
  return { folders, root };
}

export default function Sidebar() {
  const activeView = useAppStore((s) => s.activeView);
  const setActiveView = useAppStore((s) => s.setActiveView);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const notes = useAppStore((s) => s.notes);
  const billing = useAppStore((s) => s.billing);
  const user = useAppStore((s) => s.user);
  const workspaces = useAppStore((s) => s.workspaces);
  const setActiveNoteId = useAppStore((s) => s.setActiveNoteId);
  const addNote = useAppStore((s) => s.addNote);
  const updateNote = useAppStore((s) => s.updateNote);
  const expandedFolders = useAppStore((s) => s.expandedFolders);
  const toggleFolder = useAppStore((s) => s.toggleFolder);
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const setActiveWorkspaceId = useAppStore((s) => s.setActiveWorkspaceId);
  const setActiveSettingsTab = useAppStore((s) => s.setActiveSettingsTab);
  const settings = useAppStore((s) => s.settings);
  const compact = settings.compactSidebar;
  const pushAgentMessage = useAppStore((s) => s.pushAgentMessage);

  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const accountRef = useRef<HTMLDivElement>(null);

  // Folder management state
  const [ctxMenu, setCtxMenu] = useState<{ name: string; x: number; y: number } | null>(null);
  const [renamingFolder, setRenamingFolder] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [newFolderInput, setNewFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [noteCtxMenu, setNoteCtxMenu] = useState<{ noteId: string; noteFolder?: string; x: number; y: number } | null>(null);
  const [movingNote, setMovingNote] = useState<{ noteId: string; noteFolder?: string } | null>(null);
  const [moveNewFolder, setMoveNewFolder] = useState("");
  const [draggingNoteId, setDraggingNoteId] = useState<string | null>(null);
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);
  const [dragOverRoot, setDragOverRoot] = useState(false);
  const ctxRef = useRef<HTMLDivElement>(null);
  const noteCtxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
      if (ctxRef.current && !ctxRef.current.contains(e.target as Node)) {
        setCtxMenu(null);
      }
      if (noteCtxRef.current && !noteCtxRef.current.contains(e.target as Node)) {
        setNoteCtxMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setAccountOpen(false); setCtxMenu(null); setNoteCtxMenu(null); setRenamingFolder(null); setMovingNote(null); setDraggingNoteId(null); setDragOverFolder(null); setDragOverRoot(false); }
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => { document.removeEventListener("mousedown", handleClick); document.removeEventListener("keydown", handleKey); };
  }, []);

  useEffect(() => {
    if (notes.length > 2) {
      fetchGraphSnapshot().then((data) => {
        const contradictions = data.summary?.contradictions || 0;
        if (contradictions > 0) {
          pushAgentMessage({ id: "contradiction-badge", type: "warning",
            text: `${contradictions} possible contradiction${contradictions > 1 ? "s" : ""} in your notes — check Knowledge Graph`,
            timestamp: new Date().toISOString() });
        }
      }).catch(() => {});
    }
  }, [notes.length]);

  const handleNewNote = () => {
    const id = crypto.randomUUID();
    const note = {
      id,
      title: "Untitled",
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

  const handleNewFolder = () => {
    const name = newFolderName.trim();
    setNewFolderInput(false);
    setNewFolderName("");
    if (!name) return;
    const id = crypto.randomUUID();
    const note = {
      id, title: "Untitled", content: "", folder: name, tags: [],
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    };
    addNote(note);
    saveNote(note).catch(() => {});
    setActiveNoteId(id);
    setActiveView("editor");
  };

  const handleFolderRename = async (oldName: string, newName: string) => {
    setRenamingFolder(null);
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName) return;
    const affected = notes.filter((n) => n.folder === oldName);
    for (const note of affected) {
      updateNote(note.id, { folder: trimmed });
      saveNote({ ...note, folder: trimmed }).catch(() => {});
    }
  };

  const handleFolderDelete = (folderName: string) => {
    setCtxMenu(null);
    const affected = notes.filter((n) => n.folder === folderName);
    for (const note of affected) {
      updateNote(note.id, { folder: undefined });
      saveNote({ ...note, folder: "" }).catch(() => {});
    }
  };

  const handleMoveNote = (noteId: string, targetFolder: string | null) => {
    const note = notes.find((n) => n.id === noteId);
    if (!note) return;
    updateNote(noteId, { folder: targetFolder ?? undefined });
    saveNote({ ...note, folder: targetFolder ?? "" }).catch(() => {});
    setMovingNote(null);
    setMoveNewFolder("");
    setNoteCtxMenu(null);
  };

  const clearDrag = () => { setDraggingNoteId(null); setDragOverFolder(null); setDragOverRoot(false); };

  const workspaceNotes = activeWorkspaceId
    ? notes.filter((n) => n.workspace_id === activeWorkspaceId)
    : notes;
  const displayNotes = searchQuery
    ? workspaceNotes.filter((n) => (n.title || "").toLowerCase().includes(searchQuery.toLowerCase()))
    : workspaceNotes;
  const { folders, root } = buildTree(displayNotes);
  const allFolderNames = Object.keys(folders);
  const creditPct = billing && !billing.is_unlimited && billing.credits_monthly != null && billing.credits_monthly > 0
    ? Math.min(100, (((billing.credits_remaining ?? 0) / billing.credits_monthly) * 100))
    : 100;
  const creditLow = creditPct < 20;
  const displayName = user?.display_name || "Student";
  const initials = displayName.charAt(0).toUpperCase();
  const planLabel = billing?.tier_name
    || (user?.plan_tier ? user.plan_tier.charAt(0).toUpperCase() + user.plan_tier.slice(1) : "Free");

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--bg-secondary)", borderRight: "1px solid var(--border)" }}>

      {/* ── Workspace header ──────────────── */}
      <div ref={accountRef} className="relative">
        <div className={`flex items-center gap-2 px-3 ${compact ? "py-2" : "py-2.5"} flex-shrink-0`}>
          <button
            onClick={() => setAccountOpen((o) => !o)}
            className="flex items-center gap-2 flex-1 min-w-0 rounded-md transition-colors px-1.5 py-1"
            style={{ color: "var(--text-primary)" }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <span
              className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold flex-shrink-0"
              style={{ background: "var(--accent)", color: "#fff" }}
            >
              {initials}
            </span>
            <span className="text-[13px] font-semibold truncate flex-1 text-left">{displayName}</span>
            {(user?.study_streak ?? 0) > 0 && (
              <span style={{ fontSize: 12, color: "var(--text-muted)", marginRight: 4, flexShrink: 0 }}>
                🔥 {user?.study_streak}
              </span>
            )}
            <ChevronDown size={13} strokeWidth={1.5} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
          </button>
          <button
            onClick={toggleSidebar}
            className="p-1 rounded transition-colors flex-shrink-0"
            style={{ color: "var(--text-muted)" }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <PanelLeftClose size={15} strokeWidth={1.5} />
          </button>
        </div>

        {/* Account dropdown */}
        {accountOpen && (
          <div
            className="absolute left-2 right-2 z-50 rounded-lg shadow-xl overflow-hidden"
            style={{ top: "100%", background: "var(--bg-elevated)", border: "1px solid var(--border)" }}
          >
            <div className="px-3 py-2.5" style={{ borderBottom: "1px solid var(--border)" }}>
              <p className="text-[12px] font-semibold truncate" style={{ color: "var(--text-primary)" }}>{displayName}</p>
              <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>{planLabel} plan</p>
            </div>
            <div className="py-1">
              {[
                { icon: User, label: "Profile & Account", tab: "account" },
                { icon: CreditCard, label: "Billing & Credits", tab: "billing" },
              ].map(({ icon: Icon, label, tab }) => (
                <button
                  key={label}
                  onClick={() => { setActiveSettingsTab(tab); setActiveView("settings"); setAccountOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-[7px] text-[12px] transition-colors"
                  style={{ color: "var(--text-secondary)" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                >
                  <Icon size={13} strokeWidth={1.5} />
                  {label}
                </button>
              ))}
            </div>
            <div className="py-1" style={{ borderTop: "1px solid var(--border)" }}>
              <button
                onClick={async () => {
                  const { createBrowserClient } = await import("@supabase/ssr");
                  const sb = createBrowserClient(
                    process.env.NEXT_PUBLIC_SUPABASE_URL!,
                    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
                  );
                  await sb.auth.signOut();
                  window.location.href = "/login";
                }}
                className="w-full flex items-center gap-2.5 px-3 py-[7px] text-[12px] transition-colors"
                style={{ color: "#e06060" }}
                onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <LogOut size={13} strokeWidth={1.5} />
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Search ───────────────────────── */}
      <div className="px-2 mb-1">
        <button
          onClick={() => setSearchOpen((o) => !o)}
          className="w-full flex items-center gap-2 px-2.5 py-[6px] text-[13px] rounded-md transition-colors"
          style={{ color: "var(--text-muted)" }}
          onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
        >
          <Search size={14} strokeWidth={1.5} />
          <span>Search</span>
          <span className="ml-auto text-[10px] px-1.5 py-px rounded" style={{ background: "var(--bg-elevated)", color: "var(--text-muted)" }}>
            ⌘K
          </span>
        </button>
        {searchOpen && (
          <input
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter pages..."
            className="w-full mt-1 px-2.5 py-[5px] text-[12px] rounded-md outline-none"
            style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)" }}
          />
        )}
      </div>

      {/* ── Navigation ───────────────────── */}
      <nav className="px-2 space-y-px">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              onClick={() => setActiveView(id)}
              className={`w-full flex items-center gap-2.5 px-2.5 ${compact ? "py-[4px]" : "py-[6px]"} text-[13px] rounded-md transition-colors`}
              style={{
                background: active ? "var(--bg-active)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
                fontWeight: active ? 500 : 400,
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = "var(--bg-hover)"; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}
            >
              <Icon size={15} strokeWidth={1.5} style={{ color: active ? "var(--text-primary)" : "var(--text-muted)", flexShrink: 0 }} />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="my-2 mx-3" style={{ borderTop: "1px solid var(--border)" }} />

      {/* ── Pages tree ────────────────────── */}
      <div className="flex-1 overflow-y-auto px-2">
        <div className="flex items-center justify-between px-2 mb-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em]" style={{ color: "var(--text-muted)" }}>
            Pages
          </span>
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => { setNewFolderInput(true); setNewFolderName(""); }}
              title="New folder"
              className="p-0.5 rounded transition-colors"
              style={{ color: "var(--text-muted)" }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
            >
              <FolderPlus size={13} strokeWidth={1.5} />
            </button>
            <button
              onClick={handleNewNote}
              className="p-0.5 rounded transition-colors"
              style={{ color: "var(--text-muted)" }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
            >
              <Plus size={13} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* New folder input */}
        {newFolderInput && (
          <div className="px-2 mb-1">
            <input
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleNewFolder();
                if (e.key === "Escape") { setNewFolderInput(false); setNewFolderName(""); }
              }}
              onBlur={handleNewFolder}
              placeholder="Folder name…"
              className="w-full px-2.5 py-[5px] text-[12px] rounded-md outline-none"
              style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-accent)", color: "var(--text-primary)" }}
            />
          </div>
        )}

        {/* Workspace rows */}
        {workspaces.length > 0 && workspaces.map((ws) => (
          <button
            key={ws.id}
            onClick={() => setActiveWorkspaceId(activeWorkspaceId === ws.id ? null : ws.id)}
            className={`w-full flex items-center gap-2 px-2.5 ${compact ? "py-[3px]" : "py-[5px]"} text-[13px] rounded-md transition-colors`}
            style={{
              color: "var(--text-secondary)",
              background: activeWorkspaceId === ws.id ? "var(--bg-active)" : "transparent",
            }}
            onMouseEnter={e => { if (activeWorkspaceId !== ws.id) e.currentTarget.style.background = "var(--bg-hover)"; }}
            onMouseLeave={e => { if (activeWorkspaceId !== ws.id) e.currentTarget.style.background = "transparent"; }}
          >
            <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: ws.color }} />
            <span className="truncate">{ws.name}</span>
            {ws.note_count !== undefined && (
              <span className="ml-auto text-[11px]" style={{ color: "var(--text-muted)" }}>{ws.note_count}</span>
            )}
          </button>
        ))}

        {/* Folder groups */}
        {Object.entries(folders).map(([folder, folderNotes]) => {
          const open = expandedFolders.includes(folder);
          const isRenaming = renamingFolder === folder;
          return (
            <div key={folder}>
              {isRenaming ? (
                <input
                  autoFocus
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleFolderRename(folder, renameValue);
                    if (e.key === "Escape") setRenamingFolder(null);
                  }}
                  onBlur={() => handleFolderRename(folder, renameValue)}
                  className="w-full px-2.5 py-[5px] text-[12px] rounded-md outline-none mb-px"
                  style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-accent)", color: "var(--text-primary)" }}
                />
              ) : (
                <button
                  onClick={() => toggleFolder(folder)}
                  onContextMenu={(e) => { e.preventDefault(); setCtxMenu({ name: folder, x: e.clientX, y: e.clientY }); }}
                  onDragOver={(e) => { e.preventDefault(); setDragOverFolder(folder); setDragOverRoot(false); }}
                  onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverFolder(null); }}
                  onDrop={(e) => { e.preventDefault(); if (draggingNoteId) handleMoveNote(draggingNoteId, folder); clearDrag(); }}
                  className={`w-full flex items-center gap-1.5 px-2.5 ${compact ? "py-[3px]" : "py-[5px]"} text-[13px] rounded-md transition-colors`}
                  style={{
                    color: "var(--text-secondary)",
                    background: dragOverFolder === folder ? "var(--accent-subtle)" : "transparent",
                    outline: dragOverFolder === folder ? "1px solid var(--accent)" : "none",
                  }}
                  onMouseEnter={e => { if (!draggingNoteId && dragOverFolder !== folder) e.currentTarget.style.background = "var(--bg-hover)"; }}
                  onMouseLeave={e => { if (dragOverFolder !== folder) e.currentTarget.style.background = "transparent"; }}
                >
                  {open ? <ChevronDown size={11} style={{ flexShrink: 0 }} /> : <ChevronRight size={11} style={{ flexShrink: 0 }} />}
                  {open
                    ? <FolderOpen size={14} strokeWidth={1.5} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
                    : <FolderClosed size={14} strokeWidth={1.5} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
                  }
                  <span className="truncate flex-1 text-left">{folder}</span>
                  <span className="ml-auto text-[11px]" style={{ color: "var(--text-muted)" }}>{folderNotes.length}</span>
                </button>
              )}
              {open && folderNotes.map((note) => (
                <button
                  key={note.id}
                  draggable
                  onDragStart={() => setDraggingNoteId(note.id)}
                  onDragEnd={clearDrag}
                  onClick={() => { setActiveNoteId(note.id); setActiveView("editor"); }}
                  onContextMenu={(e) => { e.preventDefault(); setNoteCtxMenu({ noteId: note.id, noteFolder: folder, x: e.clientX, y: e.clientY }); }}
                  className="w-full text-left flex items-center gap-1.5 pl-8 pr-2 py-[5px] text-[13px] rounded-md truncate transition-colors"
                  style={{ color: "var(--text-muted)", opacity: draggingNoteId === note.id ? 0.4 : 1, cursor: "grab" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                >
                  <File size={13} strokeWidth={1.5} style={{ flexShrink: 0 }} />
                  <span className="truncate">{note.title || "Untitled"}</span>
                  {note.agent_status === "processing" && (
                    <span className="ml-auto inline-block w-1.5 h-1.5 rounded-full pulse-dot flex-shrink-0" style={{ background: "var(--accent)" }} />
                  )}
                </button>
              ))}
            </div>
          );
        })}

        {/* Root notes — drop here to remove from folder */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOverRoot(true); setDragOverFolder(null); }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverRoot(false); }}
          onDrop={(e) => { e.preventDefault(); if (draggingNoteId) handleMoveNote(draggingNoteId, null); clearDrag(); }}
          style={{
            borderRadius: "4px",
            outline: dragOverRoot && draggingNoteId ? "1px dashed var(--border-accent)" : "none",
            minHeight: dragOverRoot && draggingNoteId ? "32px" : undefined,
          }}
        >
        {root.map((note) => (
          <button
            key={note.id}
            draggable
            onDragStart={() => setDraggingNoteId(note.id)}
            onDragEnd={clearDrag}
            onClick={() => { setActiveNoteId(note.id); setActiveView("editor"); }}
            onContextMenu={(e) => { e.preventDefault(); setNoteCtxMenu({ noteId: note.id, noteFolder: undefined, x: e.clientX, y: e.clientY }); }}
            className={`w-full text-left flex items-center gap-1.5 px-2.5 ${compact ? "py-[3px]" : "py-[5px]"} text-[13px] rounded-md transition-colors`}
            style={{ color: "var(--text-secondary)", opacity: draggingNoteId === note.id ? 0.4 : 1, cursor: "grab" }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <File size={13} strokeWidth={1.5} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
            <span className="truncate flex-1">{note.title || "Untitled"}</span>
            {note.agent_status === "processing" && (
              <span className="ml-auto inline-block w-1.5 h-1.5 rounded-full pulse-dot flex-shrink-0" style={{ background: "var(--accent)" }} />
            )}
          </button>
        ))}
        </div>

        {/* Empty state */}
        {displayNotes.length === 0 && workspaces.length === 0 && (
          <button
            onClick={handleNewNote}
            className="w-full flex items-center gap-2 px-2.5 py-[6px] text-[13px] rounded-md transition-colors"
            style={{ color: "var(--text-muted)" }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <Plus size={13} strokeWidth={1.5} />
            Add a page
          </button>
        )}
      </div>

      {/* ── Bottom bar ───────────────────── */}
      <div className="flex-shrink-0 px-2 py-2 space-y-1" style={{ borderTop: "1px solid var(--border)" }}>

        {/* Credits */}
        {billing && (
          <button
            onClick={() => setActiveView("pricing")}
            className="w-full text-left rounded-md px-2.5 py-2 transition-colors"
            onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px]" style={{ color: creditLow ? "var(--warning)" : "var(--text-muted)" }}>
                {billing.is_unlimited ? "Unlimited" : `${billing.credits_remaining} / ${billing.credits_monthly} credits`}
              </span>
              {creditLow && !billing.is_unlimited && (
                <span className="text-[10px]" style={{ color: "var(--warning)" }}>Low</span>
              )}
            </div>
            {!billing.is_unlimited && (
              <div className="h-[2px] rounded-full overflow-hidden" style={{ background: "var(--bg-elevated)" }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${creditPct}%`, background: creditLow ? "var(--warning)" : "var(--accent)" }}
                />
              </div>
            )}
          </button>
        )}

        {/* Settings + Upgrade row */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveView("settings")}
            className="flex items-center gap-2 flex-1 px-2.5 py-[6px] text-[13px] rounded-md transition-colors"
            style={{ color: "var(--text-muted)" }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <Settings size={14} strokeWidth={1.5} />
            Settings
          </button>
          {billing && !billing.is_unlimited && (
            <button
              onClick={() => setActiveView("pricing")}
              className="flex items-center gap-1 text-[11px] px-2.5 py-[6px] rounded-md transition-colors"
              style={{ color: "var(--accent)", background: "var(--accent-subtle)" }}
            >
              <Sparkles size={11} strokeWidth={1.5} />
              Upgrade
            </button>
          )}
        </div>
        
        <div className="pt-2 mt-1 text-center" style={{ fontSize: "9px", color: "var(--text-muted)", opacity: 0.6, lineHeight: 1.4 }}>
          © 2026 Shubhang Nath Thakur<br/>All rights reserved.<br/>
          <a href="mailto:support@retenir.app" style={{ color: "var(--text-muted)", textDecoration: "none" }} onMouseEnter={e => e.currentTarget.style.color = "var(--accent)"} onMouseLeave={e => e.currentTarget.style.color = "var(--text-muted)"}>support@retenir.app</a>
        </div>
      </div>

      {/* ── Note context menu ────────────── */}
      {noteCtxMenu && (
        <div
          ref={noteCtxRef}
          style={{
            position: "fixed",
            top: noteCtxMenu.y,
            left: noteCtxMenu.x,
            zIndex: 9999,
            minWidth: "160px",
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "6px",
            boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
            padding: "4px",
          }}
        >
          <button
            onClick={() => { setMovingNote({ noteId: noteCtxMenu.noteId, noteFolder: noteCtxMenu.noteFolder }); setNoteCtxMenu(null); }}
            className="w-full flex items-center gap-2 px-3 py-[7px] text-[12px] rounded-md"
            style={{ color: "var(--text-secondary)" }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <FolderPlus size={12} strokeWidth={1.5} />
            Move to folder
          </button>
          {noteCtxMenu.noteFolder && (
            <button
              onClick={() => handleMoveNote(noteCtxMenu.noteId, null)}
              className="w-full flex items-center gap-2 px-3 py-[7px] text-[12px] rounded-md"
              style={{ color: "var(--text-muted)" }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
            >
              <FolderClosed size={12} strokeWidth={1.5} />
              Remove from folder
            </button>
          )}
        </div>
      )}

      {/* ── Move to folder modal ──────────── */}
      {movingNote && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.5)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setMovingNote(null); }}
        >
          <div
            style={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
              minWidth: "220px",
              maxWidth: "280px",
              overflow: "hidden",
            }}
          >
            <p className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--border)" }}>
              Move to folder
            </p>
            <div className="py-1 max-h-60 overflow-y-auto">
              {allFolderNames.filter((f) => f !== movingNote.noteFolder).map((f) => (
                <button
                  key={f}
                  onClick={() => handleMoveNote(movingNote.noteId, f)}
                  className="w-full flex items-center gap-2.5 px-3 py-[7px] text-[13px]"
                  style={{ color: "var(--text-secondary)" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                >
                  <FolderClosed size={13} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />
                  {f}
                </button>
              ))}
            </div>
            {/* New folder input */}
            <div className="px-3 py-2.5" style={{ borderTop: "1px solid var(--border)" }}>
              <p className="text-[11px] mb-1.5" style={{ color: "var(--text-muted)" }}>Or create a new folder</p>
              <div className="flex gap-2">
                <input
                  autoFocus={allFolderNames.filter((f) => f !== movingNote.noteFolder).length === 0}
                  value={moveNewFolder}
                  onChange={(e) => setMoveNewFolder(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && moveNewFolder.trim()) handleMoveNote(movingNote.noteId, moveNewFolder.trim());
                    if (e.key === "Escape") setMovingNote(null);
                  }}
                  placeholder="Folder name…"
                  className="flex-1 px-2.5 py-1.5 rounded text-[12px] outline-none"
                  style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-primary)" }}
                />
                <button
                  onClick={() => { if (moveNewFolder.trim()) handleMoveNote(movingNote.noteId, moveNewFolder.trim()); }}
                  disabled={!moveNewFolder.trim()}
                  className="px-3 py-1.5 rounded text-[12px]"
                  style={{ background: "var(--accent)", color: "#fff", opacity: moveNewFolder.trim() ? 1 : 0.45 }}
                >
                  Move
                </button>
              </div>
            </div>
            {movingNote.noteFolder && (
              <div style={{ borderTop: "1px solid var(--border)" }}>
                <button
                  onClick={() => handleMoveNote(movingNote.noteId, null)}
                  className="w-full flex items-center gap-2.5 px-3 py-[7px] text-[12px]"
                  style={{ color: "var(--text-muted)" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                >
                  Remove from folder
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Folder context menu ─────────── */}
      {ctxMenu && (
        <div
          ref={ctxRef}
          style={{
            position: "fixed",
            top: ctxMenu.y,
            left: ctxMenu.x,
            zIndex: 9999,
            minWidth: "140px",
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "6px",
            boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
            padding: "4px",
          }}
        >
          <button
            onClick={() => { setRenamingFolder(ctxMenu.name); setRenameValue(ctxMenu.name); setCtxMenu(null); }}
            className="w-full flex items-center gap-2 px-3 py-[7px] text-[12px] rounded-md"
            style={{ color: "var(--text-secondary)" }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <Pencil size={12} strokeWidth={1.5} />
            Rename
          </button>
          <button
            onClick={() => handleFolderDelete(ctxMenu.name)}
            className="w-full flex items-center gap-2 px-3 py-[7px] text-[12px] rounded-md"
            style={{ color: "#e06060" }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <Trash2 size={12} strokeWidth={1.5} />
            Delete folder
          </button>
        </div>
      )}
    </div>
  );
}

