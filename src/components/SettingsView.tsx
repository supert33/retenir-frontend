"use client";

import { useState, useEffect, useRef } from "react";
import { useAppStore } from "@/lib/store";
import { getBillingUsage, updateProfile, getStudentProfile, updateStudentProfile, createStripeCheckout, createStripePortal } from "@/lib/api";
import type { Theme } from "@/lib/types";
import {
  Settings,
  Palette,
  Type,
  Monitor,
  PanelLeft,
  PanelRight,
  Check,
  User,
  CreditCard,
  Plug,
  Shield,
  Camera,
  RefreshCw,
  Trash2,
  Plus,
  X,
  BookOpen,
} from "lucide-react";

const THEMES: { id: Theme; name: string; accent: string; bg: string }[] = [
  { id: "obsidian", name: "Obsidian", accent: "#6E56CF", bg: "#0F0F0F" },
  { id: "midnight", name: "Midnight", accent: "#5B8DEF", bg: "#0B0D14" },
  { id: "ember", name: "Ember", accent: "#E07C3A", bg: "#110F0C" },
  { id: "nord", name: "Nord", accent: "#88C0D0", bg: "#2E3440" },
  { id: "light", name: "Light", accent: "#6E56CF", bg: "#FAFAF8" },
];

const NOTE_FORMATS = [
  { id: "cornell" as const, name: "Cornell Method", desc: "Evidence-based, structured sections" },
  { id: "outline" as const, name: "Outline", desc: "Hierarchical bullet points" },
  { id: "freeform" as const, name: "Freeform", desc: "No structure, just write" },
];

const FONT_SIZES = [13, 14, 15, 16, 17, 18];

type Tab = "appearance" | "editor" | "account" | "billing" | "integrations" | "privacy";

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "editor", label: "Editor", icon: Type },
  { id: "account", label: "Account", icon: User },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "integrations", label: "Integrations", icon: Plug },
  { id: "privacy", label: "Privacy", icon: Shield },
];

export default function SettingsView() {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const setTheme = useAppStore((s) => s.setTheme);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const agentPanelOpen = useAppStore((s) => s.agentPanelOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const toggleAgentPanel = useAppStore((s) => s.toggleAgentPanel);
  const user = useAppStore((s) => s.user);
  const billing = useAppStore((s) => s.billing);
  const tab = useAppStore((s) => s.activeSettingsTab) as Tab;
  const setTab = useAppStore((s) => s.setActiveSettingsTab);
  const setActiveView = useAppStore((s) => s.setActiveView);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [savingName, setSavingName] = useState(false);
  const [creditHistory, setCreditHistory] = useState<{ action: string; credits_used: number; created_at: string }[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [subjectInput, setSubjectInput] = useState("");
  const [savingSubjects, setSavingSubjects] = useState(false);

  useEffect(() => { setDisplayName(user?.display_name || ""); }, [user]);

  useEffect(() => {
    if (tab === "billing" && creditHistory.length === 0) {
      setLoadingHistory(true);
      getBillingUsage()
        .then((d) => setCreditHistory(d.usage || []))
        .catch(() => {})
        .finally(() => setLoadingHistory(false));
    }
    if (tab === "account") {
      getStudentProfile()
        .then((p) => setSubjects(p.subjects || []))
        .catch(() => {});
    }
  }, [tab]);

  const handleSaveName = async () => {
    if (!displayName.trim()) return;
    setSavingName(true);
    try {
      await updateProfile({ display_name: displayName.trim() });
    } catch { /* ignore */ }
    setSavingName(false);
  };

  const addSubject = async () => {
    const val = subjectInput.trim();
    if (!val || subjects.includes(val)) { setSubjectInput(""); return; }
    const next = [...subjects, val];
    setSubjects(next);
    setSubjectInput("");
    setSavingSubjects(true);
    updateStudentProfile({ subjects: next }).catch(() => {}).finally(() => setSavingSubjects(false));
  };

  const removeSubject = (sub: string) => {
    const next = subjects.filter((s) => s !== sub);
    setSubjects(next);
    updateStudentProfile({ subjects: next }).catch(() => {});
  };

  const handleDeleteAccount = async () => {
    try {
      const { createClient } = await import("@/lib/supabase");
      const sb = createClient();
      await sb.auth.signOut();
      window.location.href = "/login";
    } catch { /* ignore */ }
  };

  const handleUpgrade = async () => {
    try {
      const { checkout_url } = await createStripeCheckout("subscription", billing?.tier === "free" ? "student" : "unlimited");
      window.location.assign(checkout_url);
    } catch {
      setActiveView("pricing");
    }
  };

  const handleManageBilling = async () => {
    try {
      const { portal_url } = await createStripePortal();
      window.location.assign(portal_url);
    } catch {
      setActiveView("pricing");
    }
  };

  const creditPct = billing && !billing.is_unlimited && billing.credits_monthly != null && billing.credits_monthly > 0
    ? Math.min(100, (((billing.credits_remaining ?? 0) / billing.credits_monthly) * 100))
    : 100;

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--bg-primary)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-6 h-12 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2">
          {!sidebarOpen && (
            <button onClick={toggleSidebar} className="p-1 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
              <PanelLeft size={16} strokeWidth={1.5} />
            </button>
          )}
          <Settings size={16} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />
          <span className="text-base font-semibold">Settings</span>
        </div>
        {!agentPanelOpen && (
          <button onClick={toggleAgentPanel} className="p-1 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
            <PanelRight size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>

      {/* Tab bar */}
      <div className="flex overflow-x-auto px-2 gap-0.5 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className="flex items-center gap-2 px-4 py-3 text-base whitespace-nowrap transition-colors"
            style={{
              color: tab === id ? "var(--accent)" : "var(--text-muted)",
              borderBottom: tab === id ? "2px solid var(--accent)" : "2px solid transparent",
              background: "transparent",
            }}
          >
            <Icon size={14} strokeWidth={1.5} />
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="w-full max-w-[1128px] mx-auto px-8 md:px-12 py-8 space-y-10">

          {/* ── APPEARANCE ──────────────── */}
          {tab === "appearance" && (
            <>
              <section>
                <div className="flex items-center gap-3 mb-6">
                  <Palette size={18} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                  <h2 className="text-lg font-semibold" style={{ letterSpacing: "-0.01em" }}>Theme</h2>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setTheme(t.id)}
                      className="surface-card flex flex-col items-center gap-3 p-4 group transition-all"
                      style={{
                        borderColor: settings.theme === t.id ? "var(--accent)" : "var(--border)",
                        boxShadow: settings.theme === t.id ? "0 0 0 1px var(--accent)" : "var(--shadow-sm)",
                      }}
                    >
                      {settings.theme === t.id && (
                        <div className="absolute top-2 right-2 w-4 h-4 rounded-full flex items-center justify-center bg-[var(--accent)]">
                          <Check size={10} strokeWidth={3} color="white" />
                        </div>
                      )}
                      <div className="w-full h-12 rounded flex items-end gap-1 p-1.5" style={{ background: t.bg }}>
                        <div className="w-2.5 h-full rounded-[2px]" style={{ background: t.accent, opacity: 0.8 }} />
                        <div className="flex-1 space-y-1">
                          <div className="h-1.5 rounded-full" style={{ background: t.id === "light" ? "#ccc" : "#444", width: "80%" }} />
                          <div className="h-1.5 rounded-full" style={{ background: t.id === "light" ? "#ddd" : "#333", width: "60%" }} />
                          <div className="h-1.5 rounded-full" style={{ background: t.id === "light" ? "#ddd" : "#333", width: "40%" }} />
                        </div>
                      </div>
                      <span className="text-[13px] font-semibold" style={{ color: settings.theme === t.id ? "var(--accent)" : "var(--text-secondary)" }}>
                        {t.name}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <div className="flex items-center gap-3 mb-6">
                  <Monitor size={18} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                  <h2 className="text-lg font-semibold" style={{ letterSpacing: "-0.01em" }}>Behaviour</h2>
                </div>
                <div className="space-y-4">
                  <ToggleRow label="Compact sidebar" desc="Reduce spacing in the left sidebar"
                    checked={settings.compactSidebar} onChange={(v) => updateSettings({ compactSidebar: v })} />
                  <ToggleRow label="Auto-save" desc="Save notes automatically as you type"
                    checked={settings.autoSave} onChange={(v) => updateSettings({ autoSave: v })} />
                </div>
              </section>
            </>
          )}

          {/* ── EDITOR ───────────────────── */}
          {tab === "editor" && (
            <section>
              <div className="flex items-center gap-3 mb-6">
                <Type size={18} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                <h2 className="text-lg font-semibold" style={{ letterSpacing: "-0.01em" }}>Editor</h2>
              </div>
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-[14px] font-semibold text-[var(--text-primary)]">Font Size</p>
                    <p className="text-[12px] text-[var(--text-muted)]">Note content font size</p>
                  </div>
                  <div className="flex gap-1 bg-[var(--bg-tertiary)] p-0.5 rounded-lg border border-[var(--border)]">
                    {FONT_SIZES.map((s) => (
                      <button key={s} onClick={() => updateSettings({ editorFontSize: s })}
                        className="w-8 h-8 rounded-md text-[13px] font-semibold transition-all"
                        style={{
                          background: settings.editorFontSize === s ? "var(--bg-primary)" : "transparent",
                          color: settings.editorFontSize === s ? "var(--text-primary)" : "var(--text-secondary)",
                          boxShadow: settings.editorFontSize === s ? "var(--shadow-sm)" : "none",
                        }}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="micro-label">Default Note Format</p>
                  <div className="flex flex-col gap-3">
                    {NOTE_FORMATS.map((f) => (
                      <button key={f.id} onClick={() => updateSettings({ noteFormat: f.id })}
                        className={`selectable-option ${settings.noteFormat === f.id ? "active" : ""}`}
                      >
                        <div className="flex-1">
                          <p className="font-semibold text-base">{f.name}</p>
                          <p className="text-base opacity-80">{f.desc}</p>
                        </div>
                        {settings.noteFormat === f.id && <Check size={16} strokeWidth={2} />}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  <ToggleRow label="Word count" desc="Show word count in the editor toolbar"
                    checked={settings.showWordCount} onChange={(v) => updateSettings({ showWordCount: v })} />
                  <ToggleRow label="Auto-index" desc="Index notes into the knowledge graph automatically"
                    checked={settings.autoIndex} onChange={(v) => updateSettings({ autoIndex: v })} />
                </div>
              </div>
            </section>
          )}

          {/* ── ACCOUNT ──────────────────── */}
          {tab === "account" && (
            <section className="space-y-6">
              <div className="flex items-center gap-3 mb-6">
                <User size={18} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                <h2 className="text-lg font-semibold" style={{ letterSpacing: "-0.01em" }}>Account</h2>
              </div>

              {/* Avatar */}
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full flex items-center justify-center text-[22px] font-bold relative"
                  style={{ background: "var(--accent)", color: "#fff" }}>
                  {(user?.display_name || "S").charAt(0).toUpperCase()}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-0 right-0 w-6 h-6 rounded-full flex items-center justify-center"
                    style={{ background: "var(--bg-tertiary)", border: "2px solid var(--border)" }}
                  >
                    <Camera size={11} style={{ color: "var(--text-muted)" }} />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={() => {}}
                  />
                </div>
                <div>
                  <p className="text-base font-semibold">{user?.display_name || "Student"}</p>
                  <p className="text-base" style={{ color: "var(--text-muted)" }}>
                    {(user as Record<string, string> | null)?.email || ""}
                  </p>
                </div>
              </div>

              <div>
                <label className="micro-label">Display Name</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSaveName()}
                    className="focus-ring flex-1"
                  />
                  <button onClick={handleSaveName} disabled={savingName}
                    className="btn-primary">
                    {savingName ? "Saving…" : "Save"}
                  </button>
                </div>
              </div>

              {/* Email (read-only) */}
              <div>
                <label className="text-base font-medium block mb-2" style={{ color: "var(--text-secondary)" }}>
                  Email
                </label>
                <div className="px-3 py-2 rounded text-base"
                  style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border)", color: "var(--text-muted)" }}>
                  {(user as Record<string, string> | null)?.email || "Signed in via OAuth"}
                </div>
                <p className="text-base mt-1" style={{ color: "var(--text-muted)" }}>
                  Change email via your provider settings
                </p>
              </div>

              {/* My Subjects */}
              <div className="surface-card p-5">
                <label className="text-[14px] font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2 mb-1">
                  <BookOpen size={16} strokeWidth={1.5} className="text-[var(--accent)]" />
                  My Subjects
                  {savingSubjects && <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] ml-2">Saving…</span>}
                </label>
                <p className="text-[13px] mb-4 text-[var(--text-muted)]">
                  Used for study plans, autopilot, and agent context.
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {subjects.map((sub) => (
                    <span
                      key={sub}
                      className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent)] border border-[var(--border-accent)]"
                    >
                      {sub}
                      <button
                        onClick={() => removeSubject(sub)}
                        className="hover:text-[var(--error)] transition-colors"
                      >
                        <X size={12} strokeWidth={2.5} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={subjectInput}
                    onChange={(e) => setSubjectInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") void addSubject(); }}
                    placeholder="e.g. Biology, Calculus…"
                    className="focus-ring flex-1"
                  />
                  <button
                    onClick={() => void addSubject()}
                    disabled={!subjectInput.trim()}
                    className="btn-secondary"
                  >
                    <Plus size={14} strokeWidth={2} />
                    Add
                  </button>
                </div>
              </div>

              {/* Danger zone */}
              <div className="pt-6 mt-6 border-t border-[var(--border)]">
                <p className="text-[13px] font-bold tracking-widest uppercase mb-4 text-[var(--error)]">Danger Zone</p>
                {!deleteConfirm ? (
                  <button onClick={() => setDeleteConfirm(true)}
                    className="btn-ghost text-[var(--error)] hover:bg-[var(--error-subtle)] border border-[var(--error)]">
                    <Trash2 size={14} strokeWidth={2} />
                    Delete Account
                  </button>
                ) : (
                  <div className="surface-card p-4 border-[var(--error)] bg-[var(--error-subtle)]">
                    <p className="text-[13px] font-semibold text-[var(--error)] mb-3">
                      This will permanently delete your account and all data. This cannot be undone.
                    </p>
                    <div className="flex gap-2">
                      <button onClick={handleDeleteAccount} className="btn-primary bg-[var(--error)] hover:bg-[var(--error)]/90 border-transparent text-white">
                        Yes, delete everything
                      </button>
                      <button onClick={() => setDeleteConfirm(false)} className="btn-secondary border-[var(--error)]/20 text-[var(--error)] hover:bg-transparent">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ── BILLING ──────────────────── */}
          {tab === "billing" && (
            <section className="space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <CreditCard size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                <h2 className="text-lg font-semibold">Billing</h2>
              </div>

              {/* Plan card */}
              <div className="p-4 rounded-lg space-y-3" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-base font-semibold capitalize">
                      {billing?.tier_name || "Free"} Plan
                    </p>
                    <p className="text-base" style={{ color: "var(--text-muted)" }}>
                      {billing?.is_unlimited
                        ? "Unlimited credits"
                        : billing
                        ? `${billing.credits_remaining ?? 0} / ${billing.credits_monthly ?? 0} credits remaining`
                        : "Loading…"}
                    </p>
                  </div>
                  <button
                    onClick={() => useAppStore.getState().setActiveView("pricing")}
                    className="text-base px-3 py-2 rounded"
                    style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}>
                    Upgrade
                  </button>
                </div>
                {billing && !billing.is_unlimited && (
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
                    <div className="h-full rounded-full transition-all"
                      style={{ width: `${creditPct}%`, background: creditPct < 20 ? "#F5A623" : "var(--accent)" }} />
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => void handleUpgrade()}
                    className="px-3 py-2 rounded text-base font-medium"
                    style={{ background: "var(--accent)", color: "white" }}
                  >
                    Upgrade with Stripe
                  </button>
                  <button
                    onClick={() => void handleManageBilling()}
                    className="px-3 py-2 rounded text-base font-medium"
                    style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}
                  >
                    Manage subscription
                  </button>
                </div>
              </div>

              {/* Credit history */}
              <div>
                <p className="text-base font-semibold mb-3">Credit History</p>
                {loadingHistory ? (
                  <p className="text-base" style={{ color: "var(--text-muted)" }}>Loading…</p>
                ) : creditHistory.length === 0 ? (
                  <p className="text-base" style={{ color: "var(--text-muted)" }}>No credit transactions yet</p>
                ) : (
                  <div className="rounded overflow-hidden" style={{ border: "1px solid var(--border)" }}>
                    <table className="w-full text-base">
                      <thead>
                        <tr style={{ background: "var(--bg-secondary)", borderBottom: "1px solid var(--border)" }}>
                          <th className="text-left px-3 py-2 font-medium" style={{ color: "var(--text-muted)" }}>Action</th>
                          <th className="text-right px-3 py-2 font-medium" style={{ color: "var(--text-muted)" }}>Credits</th>
                          <th className="text-right px-3 py-2 font-medium" style={{ color: "var(--text-muted)" }}>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {creditHistory.slice(0, 20).map((row, i) => (
                          <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                            <td className="px-3 py-2" style={{ color: "var(--text-primary)" }}>{row.action}</td>
                            <td className="px-3 py-2 text-right" style={{ color: "#e85d5d" }}>−{row.credits_used}</td>
                            <td className="px-3 py-2 text-right" style={{ color: "var(--text-muted)" }}>
                              {new Date(row.created_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ── INTEGRATIONS ─────────────── */}
          {tab === "integrations" && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Plug size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                <h2 className="text-lg font-semibold">Integrations</h2>
              </div>
              {[
                { name: "Notion", desc: "Sync notes to Notion pages" },
                { name: "Google Drive", desc: "Import files from Drive" },
                { name: "Obsidian", desc: "Export to Obsidian vault" },
              ].map((item) => (
                <div key={item.name} className="flex items-center justify-between px-4 py-3 rounded"
                  style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                  <div>
                    <p className="text-base font-medium" style={{ color: "var(--text-primary)" }}>{item.name}</p>
                    <p className="text-base" style={{ color: "var(--text-muted)" }}>{item.desc}</p>
                  </div>
                  <span className="text-micro font-display font-bold px-2 py-0.5 rounded"
                    style={{ background: "var(--bg-tertiary)", color: "var(--text-muted)" }}>
                    Coming soon
                  </span>
                </div>
              ))}
            </section>
          )}

          {/* ── PRIVACY ──────────────────── */}
          {tab === "privacy" && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Shield size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                <h2 className="text-lg font-semibold">Privacy & Data</h2>
              </div>
              <div className="p-4 rounded-lg text-base space-y-2"
                style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", color: "var(--text-secondary)" }}>
                <p>Your notes and data are stored in Supabase and are private to your account.</p>
                <p>Audio recordings are processed by third-party APIs (Deepgram, OpenAI Whisper) and are not stored on our servers.</p>
                <p>AI chat messages are sent to Groq for inference and are not persisted beyond your session.</p>
              </div>
              <button className="flex items-center gap-2 px-4 py-2 rounded text-base"
                style={{ border: "1px solid var(--border)", color: "var(--text-secondary)" }}>
                <RefreshCw size={13} />
                Export all my data
              </button>
            </section>
          )}

          {/* About footer */}
          <div className="text-center pt-4 pb-8" style={{ borderTop: "1px solid var(--border)" }}>
            <p className="text-base font-bold tracking-[0.2em] uppercase" style={{ color: "var(--accent)" }}>Retenir</p>
            <p className="text-base mt-1" style={{ color: "var(--text-muted)" }}>The Agentic Study OS · v0.1.0</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ label, desc, checked, onChange }: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-3 surface-card">
      <div>
        <p className="text-[13px] font-bold text-[var(--text-primary)]">{label}</p>
        <p className="text-[12px] text-[var(--text-muted)]">{desc}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className="w-10 h-6 rounded-full relative transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        style={{ background: checked ? "var(--accent)" : "var(--bg-tertiary)", border: "1px solid var(--border)" }}
      >
        <div
          className="absolute top-1 w-3.5 h-3.5 rounded-full bg-white transition-transform shadow-sm"
          style={{ transform: checked ? "translateX(20px)" : "translateX(4px)" }}
        />
      </button>
    </div>
  );
}
