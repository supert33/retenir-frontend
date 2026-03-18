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

export type TreeNode = {
  name: string;
  path: string;
  notes: { id: string; title: string; folder?: string; agent_status?: string }[];
  folders: Record<string, TreeNode>;
};

function buildTree(notes: { id: string; title: string; folder?: string; agent_status?: string }[]) {
  const tree: Record<string, TreeNode> = {};
  const root: typeof notes = [];
  const allFolderPaths = new Set<string>();

  for (const n of notes) {
    if (n.folder) {
      const parts = n.folder.split("/").filter(Boolean);
      let currentLevel = tree;
      let currentPath = "";

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        currentPath = currentPath ? `${currentPath}/${part}` : part;
        allFolderPaths.add(currentPath);

        if (!currentLevel[part]) {
          currentLevel[part] = {
            name: part,
            path: currentPath,
            notes: [],
            folders: {},
          };
        }

        if (i === parts.length - 1) {
          currentLevel[part].notes.push(n);
        }
        currentLevel = currentLevel[part].folders;
      }
    } else {
      root.push(n);
    }
  }
  return { tree, root, allFolderPaths: Array.from(allFolderPaths) };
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
  const [newFolderInput, setNewFolderInput] = useState<{ active: boolean; parentPath?: string }>({ active: false });
  const [newFolderName, setNewFolderName] = useState("");
  const [noteCtxMenu, setNoteCtxMenu] = useState<{ noteId: string; noteFolder?: string; x: number; y: number } | null>(null);
  const [movingNote, setMovingNote] = useState<{ noteId: string; noteFolder?: string } | null>(null);
  const [moveNewFolder, setMoveNewFolder] = useState("");
  const [draggingNoteId, setDraggingNoteId] = useState<string | null>(null);
  const [draggingFolderPath, setDraggingFolderPath] = useState<string | null>(null);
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
      if (e.key === "Escape") { setAccountOpen(false); setCtxMenu(null); setNoteCtxMenu(null); setRenamingFolder(null); setMovingNote(null); setDraggingNoteId(null); setDraggingFolderPath(null); setDragOverFolder(null); setDragOverRoot(false); }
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
          pushAgentMessage({
            id: "contradiction-badge", type: "warning",
            text: `${contradictions} possible contradiction${contradictions > 1 ? "s" : ""} in your notes — check Knowledge Graph`,
            timestamp: new Date().toISOString()
          });
        }
      }).catch(() => { });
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
    saveNote(note).catch(() => { });
    setActiveNoteId(id);
    setActiveView("editor");
  };

  const handleNewFolder = () => {
    const name = newFolderName.trim();
    const parent = newFolderInput.parentPath;
    setNewFolderInput({ active: false });
    setNewFolderName("");
    if (!name) return;
    
    // Prevent slashes in the new segment name itself
    const safeName = name.replace(/\//g, "");
    if (!safeName) return;
    
    const folderPath = parent ? `${parent}/${safeName}` : safeName;
    const id = crypto.randomUUID();
    const note = {
      id, title: "Untitled", content: "", folder: folderPath, tags: [],
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    };
    addNote(note);
    saveNote(note).catch(() => { });
    setActiveNoteId(id);
    setActiveView("editor");
  };

  const handleFolderRename = async (oldPath: string, newName: string) => {
    setRenamingFolder(null);
    if (!newName.trim()) return;
    // Don't allow slashes in the renamed segment
    const safeName = newName.trim().replace(/\//g, "");
    if (!safeName) return;
    
    const parts = oldPath.split("/");
    parts[parts.length - 1] = safeName;
    const newPath = parts.join("/");
    
    if (oldPath === newPath) return;

    const affected = notes.filter((n) => n.folder === oldPath || n.folder?.startsWith(`${oldPath}/`));
    for (const note of affected) {
      const updatedFolder = note.folder === oldPath 
        ? newPath 
        : note.folder?.replace(`${oldPath}/`, `${newPath}/`);
        
      updateNote(note.id, { folder: updatedFolder });
      saveNote({ ...note, folder: updatedFolder }).catch(() => { });
    }
  };

  const handleFolderDelete = (folderPath: string) => {
    setCtxMenu(null);
    const affected = notes.filter((n) => n.folder === folderPath || n.folder?.startsWith(`${folderPath}/`));
    for (const note of affected) {
      updateNote(note.id, { folder: undefined });
      saveNote({ ...note, folder: "" }).catch(() => { });
    }
  };

  const handleMoveNote = (noteId: string, targetFolder: string | null) => {
    const note = notes.find((n) => n.id === noteId);
    if (!note) return;
    updateNote(noteId, { folder: targetFolder ?? undefined });
    saveNote({ ...note, folder: targetFolder ?? "" }).catch(() => { });
    setMovingNote(null);
    setMoveNewFolder("");
    setNoteCtxMenu(null);
  };

  const handleMoveFolder = (oldPath: string, targetPath: string | null) => {
    const folderName = oldPath.split("/").pop();
    if (!folderName) return;
    const newPath = targetPath ? `${targetPath}/${folderName}` : folderName;
    if (oldPath === newPath || newPath.startsWith(`${oldPath}/`)) return;

    const affected = notes.filter((n) => n.folder === oldPath || n.folder?.startsWith(`${oldPath}/`));
    for (const note of affected) {
      const updatedFolder = note.folder === oldPath 
        ? newPath 
        : note.folder?.replace(`${oldPath}/`, `${newPath}/`);
        
      updateNote(note.id, { folder: updatedFolder });
      saveNote({ ...note, folder: updatedFolder }).catch(() => { });
    }
    setDraggingFolderPath(null);
  };

  const clearDrag = () => { setDraggingNoteId(null); setDraggingFolderPath(null); setDragOverFolder(null); setDragOverRoot(false); };

  const workspaceNotes = activeWorkspaceId
    ? notes.filter((n) => n.workspace_id === activeWorkspaceId)
    : notes;
  const displayNotes = searchQuery
    ? workspaceNotes.filter((n) => (n.title || "").toLowerCase().includes(searchQuery.toLowerCase()))
    : workspaceNotes;
  const { tree, root, allFolderPaths } = buildTree(displayNotes);
  const allFolderNames = allFolderPaths;
  const creditPct = billing && !billing.is_unlimited && billing.credits_monthly != null && billing.credits_monthly > 0
    ? Math.min(100, (((billing.credits_remaining ?? 0) / billing.credits_monthly) * 100))
    : 100;
  const creditLow = creditPct < 20;
  const displayName = user?.display_name || "Student";
  const initials = displayName.charAt(0).toUpperCase();
  const planLabel = billing?.tier_name
    || (user?.plan_tier ? user.plan_tier.charAt(0).toUpperCase() + user.plan_tier.slice(1) : "Free");

  return (
    <div className="h-full flex flex-col p-4 border-r" style={{ background: "var(--bg-secondary)", borderColor: "var(--border-accent)" }}>

      {/* ── Workspace header ──────────────── */}
      <div ref={accountRef} className="relative mb-2">
        <div className={`flex items-center gap-2 px-2 ${compact ? "py-2" : "py-2.5"} flex-shrink-0`}>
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
      <div className="px-2 mb-3">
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
      <nav className="px-2 flex flex-col gap-2">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              onClick={() => setActiveView(id)}
              className="flex w-full items-center gap-3 px-3 py-2 rounded-md transition-colors"
              style={{
                background: active ? "var(--bg-active)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
                fontWeight: active ? 500 : 400,
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = "var(--bg-hover)"; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}
            >
              <Icon size={16} strokeWidth={1.5} style={{ color: active ? "var(--text-primary)" : "var(--text-muted)", flexShrink: 0 }} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="my-2 mx-3" style={{ borderTop: "1px solid var(--border)" }} />

      {/* ── Pages tree ────────────────────── */}
      <div className="flex-1 overflow-y-auto px-2 scrollbar-hide">
        <div className="flex items-center justify-between px-2 mb-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em]" style={{ color: "var(--text-muted)" }}>
            Pages
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setNewFolderInput({ active: true }); setNewFolderName(""); }}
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

        {/* Top-level new folder input */}
        {newFolderInput.active && !newFolderInput.parentPath && (
          <div className="px-2 mb-1">
            <input
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleNewFolder();
                if (e.key === "Escape") { setNewFolderInput({ active: false }); setNewFolderName(""); }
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
        {/* Folder recursive rendering component inline or map */}
        {Object.values(tree).map((node) => (
          <FolderTreeItem
            key={node.path}
            node={node}
            depth={0}
            expandedFolders={expandedFolders}
            toggleFolder={toggleFolder}
            compact={compact}
            renamingFolder={renamingFolder}
            setRenamingFolder={setRenamingFolder}
            renameValue={renameValue}
            setRenameValue={setRenameValue}
            handleFolderRename={handleFolderRename}
            dragOverFolder={dragOverFolder}
            setDragOverFolder={setDragOverFolder}
            setDragOverRoot={setDragOverRoot}
            draggingNoteId={draggingNoteId}
            draggingFolderPath={draggingFolderPath}
            setDraggingFolderPath={setDraggingFolderPath}
            handleMoveNote={handleMoveNote}
            handleMoveFolder={handleMoveFolder}
            clearDrag={clearDrag}
            setCtxMenu={setCtxMenu}
            setActiveNoteId={setActiveNoteId}
            setActiveView={setActiveView}
            setNoteCtxMenu={setNoteCtxMenu}
            setDraggingNoteId={setDraggingNoteId}
            newFolderInput={newFolderInput}
            setNewFolderInput={setNewFolderInput}
            newFolderName={newFolderName}
            setNewFolderName={setNewFolderName}
            handleNewFolder={handleNewFolder}
          />
        ))}

        {/* Root notes — drop here to remove from folder */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOverRoot(true); setDragOverFolder(null); }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverRoot(false); }}
          onDrop={(e) => { e.preventDefault(); if (draggingNoteId) handleMoveNote(draggingNoteId, null); else if (draggingFolderPath) handleMoveFolder(draggingFolderPath, null); clearDrag(); }}
          className="flex-1 pb-16" // Added flex-1 and pb-16 to make the drop target fill out the height and give extra padding at the bottom
          style={{
            borderRadius: "4px",
            outline: dragOverRoot && (draggingNoteId || draggingFolderPath) ? "1px dashed var(--border-accent)" : "none",
            minHeight: dragOverRoot && (draggingNoteId || draggingFolderPath) ? "32px" : "100%", // Also ensure empty height is 100% of flex container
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
          © 2026 Shubhang Nath Thakur<br />All rights reserved.<br />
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
            onClick={() => { setNewFolderInput({ active: true, parentPath: ctxMenu.name }); setNewFolderName(""); toggleFolder(ctxMenu.name); setCtxMenu(null); }}
            className="w-full flex items-center gap-2 px-3 py-[7px] text-[12px] rounded-md mb-1"
            style={{ color: "var(--text-primary)" }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <FolderPlus size={12} strokeWidth={1.5} />
            New folder
          </button>
          <button
            onClick={() => { setRenamingFolder(ctxMenu.name); setRenameValue(ctxMenu.name.split("/").pop() || ctxMenu.name); setCtxMenu(null); }}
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

function FolderTreeItem(props: any) {
  const { node, depth, expandedFolders, toggleFolder, compact, renamingFolder, setRenamingFolder, renameValue, setRenameValue, handleFolderRename, dragOverFolder, setDragOverFolder, setDragOverRoot, draggingNoteId, draggingFolderPath, setDraggingFolderPath, handleMoveNote, handleMoveFolder, clearDrag, setCtxMenu, setActiveNoteId, setActiveView, setNoteCtxMenu, setDraggingNoteId, newFolderInput, setNewFolderInput, newFolderName, setNewFolderName, handleNewFolder } = props;
  const open = expandedFolders.includes(node.path);
  const isRenaming = renamingFolder === node.path;
  const indent = depth * 12;

  // We ensure toggleFolder works, which updates expandedFolders recursively
  // when setting parents.

  return (
    <div key={node.path}>
      {isRenaming ? (
        <div style={{ paddingLeft: indent, paddingRight: 8 }}>
          <input
            autoFocus
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleFolderRename(node.path, renameValue);
              if (e.key === "Escape") setRenamingFolder(null);
            }}
            onBlur={() => handleFolderRename(node.path, renameValue)}
            className="w-full px-2.5 py-[5px] text-[12px] rounded-md outline-none mb-px"
            style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-accent)", color: "var(--text-primary)" }}
          />
        </div>
      ) : (
        <button
          draggable
          onDragStart={(e) => { e.stopPropagation(); setDraggingFolderPath(node.path); }}
          onDragEnd={clearDrag}
          onClick={() => toggleFolder(node.path)}
          onContextMenu={(e) => { e.preventDefault(); setCtxMenu({ name: node.path, x: e.clientX, y: e.clientY }); }}
          onDragOver={(e) => { e.preventDefault(); setDragOverFolder(node.path); setDragOverRoot(false); }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverFolder(null); }}
          onDrop={(e) => { e.preventDefault(); if (draggingNoteId) handleMoveNote(draggingNoteId, node.path); else if (draggingFolderPath && draggingFolderPath !== node.path && !node.path.startsWith(`${draggingFolderPath}/`)) handleMoveFolder(draggingFolderPath, node.path); clearDrag(); }}
          className={`w-full flex items-center gap-1.5 pr-6 ${compact ? "py-[3px]" : "py-[5px]"} text-[13px] rounded-md transition-colors`}
          style={{
            paddingLeft: 10 + indent,
            color: "var(--text-secondary)",
            background: dragOverFolder === node.path ? "var(--accent-subtle)" : "transparent",
            outline: dragOverFolder === node.path ? "1px solid var(--accent)" : "none",
            opacity: draggingFolderPath === node.path ? 0.4 : 1,
            cursor: "grab",
          }}
          onMouseEnter={e => { if (!draggingNoteId && !draggingFolderPath && dragOverFolder !== node.path) e.currentTarget.style.background = "var(--bg-hover)"; }}
          onMouseLeave={e => { if (dragOverFolder !== node.path) e.currentTarget.style.background = "transparent"; }}
        >
          {open ? <ChevronDown size={11} style={{ flexShrink: 0 }} /> : <ChevronRight size={11} style={{ flexShrink: 0 }} />}
          {open
            ? <FolderOpen size={14} strokeWidth={1.5} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
            : <FolderClosed size={14} strokeWidth={1.5} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
          }
          <span className="truncate flex-1 text-left">{node.name}</span>
          <span className="ml-auto text-[11px]" style={{ color: "var(--text-muted)" }}>{node.notes.length + Object.keys(node.folders).length}</span>
        </button>
      )}

      {open && (
        <>
          {newFolderInput.active && newFolderInput.parentPath === node.path && (
            <div className="mb-1" style={{ paddingLeft: 10 + indent + 16, paddingRight: 8 }}>
              <input
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleNewFolder();
                  if (e.key === "Escape") { setNewFolderInput({ active: false }); setNewFolderName(""); }
                }}
                onBlur={handleNewFolder}
                placeholder="Folder name…"
                className="w-full px-2.5 py-[5px] text-[12px] rounded-md outline-none"
                style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-accent)", color: "var(--text-primary)" }}
              />
            </div>
          )}
          {Object.values(node.folders).map((child: any) => (
            <FolderTreeItem key={child.path} {...props} node={child} depth={depth + 1} />
          ))}
          {node.notes.map((note: any) => (
            <button
              key={note.id}
              draggable
              onDragStart={(e) => { e.stopPropagation(); setDraggingNoteId(note.id); }}
              onDragEnd={clearDrag}
              onClick={() => { setActiveNoteId(note.id); setActiveView("editor"); }}
              onContextMenu={(e) => { e.preventDefault(); setNoteCtxMenu({ noteId: note.id, noteFolder: node.path, x: e.clientX, y: e.clientY }); }}
              className={`w-full text-left flex items-center gap-1.5 pr-6 ${compact ? "py-[3px]" : "py-[5px]"} text-[13px] rounded-md truncate transition-colors`}
              style={{ paddingLeft: 10 + indent + 16, color: "var(--text-muted)", opacity: draggingNoteId === note.id ? 0.4 : 1, cursor: "grab" }}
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
        </>
      )}
    </div>
  );
}

