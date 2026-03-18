"use client";

import { useState, useCallback } from "react";
import { useAppStore } from "@/lib/store";
import { chatCompletion, ragQuery, saveNote, essayDiff } from "@/lib/api";
import {
  PenLine,
  PanelLeft,
  PanelRight,
  Loader2,
  Sparkles,
  Search,
  ShieldAlert,
  Download,
  FileText,
  Copy,
  Check,
} from "lucide-react";

type Tab = "scaffold" | "citations" | "checker";
type EssayType = "argumentative" | "analytical" | "expository" | "compare-contrast" | "reflective";

const ESSAY_TYPES: { id: EssayType; label: string; desc: string }[] = [
  { id: "argumentative", label: "Argumentative", desc: "Take a clear position and defend it" },
  { id: "analytical", label: "Analytical", desc: "Break down and interpret a topic" },
  { id: "expository", label: "Expository", desc: "Explain or describe objectively" },
  { id: "compare-contrast", label: "Compare & Contrast", desc: "Examine similarities and differences" },
  { id: "reflective", label: "Reflective", desc: "Personal reflection on an experience or idea" },
];

interface ScaffoldSection {
  title: string;
  purpose: string;
  points: string[];
  wordGuide: string;
}

interface CitationResult {
  excerpt: string;
  source: string;
  relevance: string;
}

interface ArgumentIssue {
  type: "logical_fallacy" | "unsupported_claim" | "weak_evidence" | "missing_counterargument" | "unclear_reasoning";
  description: string;
  suggestion: string;
  severity: "low" | "medium" | "high";
}

export default function EssayTools() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const agentPanelOpen = useAppStore((s) => s.agentPanelOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const toggleAgentPanel = useAppStore((s) => s.toggleAgentPanel);
  const pushAgentMessage = useAppStore((s) => s.pushAgentMessage);
  const addNote = useAppStore((s) => s.addNote);
  const setActiveNoteId = useAppStore((s) => s.setActiveNoteId);
  const setActiveView = useAppStore((s) => s.setActiveView);

  const [activeTab, setActiveTab] = useState<Tab>("scaffold");

  // Scaffold state
  const [thesis, setThesis] = useState("");
  const [essayType, setEssayType] = useState<EssayType>("argumentative");
  const [wordCount, setWordCount] = useState<number | string>(1000);
  const [isCustomWordCount, setIsCustomWordCount] = useState(false);
  const [sections, setSections] = useState<ScaffoldSection[]>([]);
  const [loadingScaffold, setLoadingScaffold] = useState(false);

  // Citation miner state
  const [claim, setClaim] = useState("");
  const [citations, setCitations] = useState<CitationResult[]>([]);
  const [loadingCitations, setLoadingCitations] = useState(false);

  // Argument checker state
  const [argumentText, setArgumentText] = useState("");
  const [issues, setIssues] = useState<ArgumentIssue[]>([]);
  const [strengthSummary, setStrengthSummary] = useState("");
  const [loadingChecker, setLoadingChecker] = useState(false);

  const [copied, setCopied] = useState(false);

  // Draft history state
  const [drafts, setDrafts] = useState<Array<{id: string; content: string; timestamp: string; label: string}>>([]);
  const [diffResult, setDiffResult] = useState<any>(null);
  const [selectedDraftIds, setSelectedDraftIds] = useState<string[]>([]);
  const [diffLoading, setDiffLoading] = useState(false);

  const handleGenerateScaffold = useCallback(async () => {
    if (!thesis.trim() || loadingScaffold) return;
    setLoadingScaffold(true);
    setSections([]);

    const numWords = Number(wordCount) || 1000;
    const prompt = `You are an expert essay writing tutor. The student wants to write a ${essayType} essay (~${numWords} words) with this thesis: "${thesis}".

Generate a detailed structural scaffold with:
- Introduction (hook + context + thesis statement)
- ${numWords < 700 ? "2-3" : numWords < 1500 ? "3-4" : "4-5"} body paragraphs (each with a clear topic sentence, 2-3 supporting points, a link back to thesis)
- Conclusion (restate thesis differently + so-what + call to action/forward look)

Respond ONLY with valid JSON in this exact structure:
[
  {
    "title": "section name",
    "purpose": "what this section achieves",
    "points": ["point 1", "point 2", "point 3"],
    "wordGuide": "~150 words"
  }
]`;

    try {
      const res = await chatCompletion([{ role: "user", content: prompt }], { max_tokens: 2048 });
      const raw = res.choices?.[0]?.message?.content || "[]";
      // Extract JSON array from response (handle markdown code blocks)
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      const parsed: ScaffoldSection[] = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
      setSections(parsed);
      setDrafts(prev => {
        const newDraft = { id: crypto.randomUUID(), content: raw, timestamp: new Date().toISOString(), label: `Draft ${prev.length + 1}` };
        return [...prev, newDraft];
      });
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "success",
        text: `Essay scaffold generated — ${parsed.length} sections`,
        timestamp: new Date().toISOString(),
      });
    } catch (e: unknown) {
      const is402 = (e as { status?: number })?.status === 402;
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: is402
          ? "⚡ Essay scaffold requires a subscription. Go to Settings → Billing to upgrade your plan."
          : "Failed to generate scaffold. Is the backend running?",
        timestamp: new Date().toISOString(),
      });
    }
    setLoadingScaffold(false);
  }, [thesis, essayType, wordCount, loadingScaffold, pushAgentMessage]);

  const handleSaveScaffoldAsNote = useCallback(() => {
    if (sections.length === 0) return;
    const content = sections.map((section) => (
      `## ${section.title}\n\n` +
      `*${section.purpose}* · ${section.wordGuide}\n\n` +
      section.points.map((p) => `- ${p}`).join("\n") +
      "\n"
    )).join("\n");
    const noteContent = `# Essay Scaffold\n\n**Thesis:** ${thesis}\n**Type:** ${essayType}\n**Target:** ~${wordCount} words\n\n---\n\n${content}`;
    const id = crypto.randomUUID();
    const note = { id, title: `Essay Scaffold: ${thesis.slice(0, 50)}`, content: noteContent, tags: ["essay", "scaffold"], created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    addNote(note);
    saveNote(note).catch(() => {});
    setActiveNoteId(id);
    setActiveView("editor");
    pushAgentMessage({ id: crypto.randomUUID(), type: "success", text: "Scaffold saved as a note", timestamp: new Date().toISOString() });
  }, [sections, thesis, essayType, wordCount, addNote, saveNote, setActiveNoteId, setActiveView, pushAgentMessage]);

  const handleFindCitations = useCallback(async () => {
    if (!claim.trim() || loadingCitations) return;
    setLoadingCitations(true);
    setCitations([]);

    try {
      const res = await ragQuery(
        `Find evidence, quotes, or supporting passages from my notes for this claim: "${claim}". For each result, give the exact passage, the source note title, and explain why it supports the claim.`
      );

      // Parse the free-text response into structured citations
      const rawAnswer = res.answer || "";
      const sources = res.sources || [];

      // Build structured results
      const results: CitationResult[] = sources.map((source, i) => ({
        excerpt: `Evidence ${i + 1} from "${source}"`,
        source,
        relevance: i === 0 ? rawAnswer : `See the full RAG response for additional context from ${source}`,
      }));

      // Add the main answer as a summary entry if no structured sources
      if (results.length === 0) {
        setCitations([{ excerpt: rawAnswer, source: "RAG Search", relevance: "Direct answer from your note vault" }]);
      } else {
        // Add the full answer as the first result
        results.unshift({ excerpt: rawAnswer, source: "Summary", relevance: `Supporting evidence for: "${claim}"` });
        setCitations(results);
      }

      pushAgentMessage({ id: crypto.randomUUID(), type: "success", text: `Citations found from ${sources.length} source(s)`, timestamp: new Date().toISOString() });
    } catch {
      pushAgentMessage({ id: crypto.randomUUID(), type: "error", text: "Failed to search notes for citations", timestamp: new Date().toISOString() });
    }
    setLoadingCitations(false);
  }, [claim, loadingCitations, pushAgentMessage]);

  const handleCheckArgument = useCallback(async () => {
    if (!argumentText.trim() || loadingChecker) return;
    setLoadingChecker(true);
    setIssues([]);
    setStrengthSummary("");

    const prompt = `You are a critical thinking tutor. Analyze this argument for logical quality:

"${argumentText}"

Identify logical fallacies, unsupported claims, weak evidence, missing counterarguments, and unclear reasoning.

Respond ONLY with valid JSON:
{
  "strength_summary": "2-3 sentence overall assessment",
  "issues": [
    {
      "type": "logical_fallacy" | "unsupported_claim" | "weak_evidence" | "missing_counterargument" | "unclear_reasoning",
      "description": "what the issue is",
      "suggestion": "how to fix it",
      "severity": "low" | "medium" | "high"
    }
  ]
}`;

    try {
      const res = await chatCompletion([{ role: "user", content: prompt }], { max_tokens: 1024 });
      const raw = res.choices?.[0]?.message?.content || "{}";
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as { strength_summary?: string; issues?: ArgumentIssue[] };
        setStrengthSummary(parsed.strength_summary || "");
        setIssues(parsed.issues || []);
      }
      pushAgentMessage({ id: crypto.randomUUID(), type: "success", text: "Argument analysis complete", timestamp: new Date().toISOString() });
    } catch (e: unknown) {
      const is402 = (e as { status?: number })?.status === 402;
      pushAgentMessage({
        id: crypto.randomUUID(),
        type: "error",
        text: is402
          ? "⚡ Argument analysis requires a subscription. Go to Settings → Billing to upgrade your plan."
          : "Failed to analyze argument",
        timestamp: new Date().toISOString(),
      });
    }
    setLoadingChecker(false);
  }, [argumentText, loadingChecker, pushAgentMessage]);

  const copyScaffold = () => {
    const text = sections.map((s) => `## ${s.title}\n${s.purpose}\n${s.points.map((p) => `• ${p}`).join("\n")}`).join("\n\n");
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const runDiff = async () => {
    const [idA, idB] = selectedDraftIds;
    const draftA = drafts.find(d => d.id === idA);
    const draftB = drafts.find(d => d.id === idB);
    if (!draftA || !draftB) return;
    setDiffLoading(true);
    try {
      const data = await essayDiff(draftA.content, draftB.content);
      setDiffResult(data);
    } catch (e) {
      console.error('Diff failed', e);
    } finally {
      setDiffLoading(false);
    }
  };

  const SEVERITY_COLORS: Record<string, string> = {
    high: "var(--error)",
    medium: "var(--warning)",
    low: "var(--text-muted)",
  };

  const ISSUE_LABELS: Record<string, string> = {
    logical_fallacy: "Logical Fallacy",
    unsupported_claim: "Unsupported Claim",
    weak_evidence: "Weak Evidence",
    missing_counterargument: "Missing Counterargument",
    unclear_reasoning: "Unclear Reasoning",
  };

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--bg-primary)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-12 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2">
          {!sidebarOpen && (
            <button onClick={toggleSidebar} className="p-1 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
              <PanelLeft size={16} strokeWidth={1.5} />
            </button>
          )}
          <PenLine size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
          <span className="text-[13px] font-semibold">Writing Tools</span>
        </div>
        {!agentPanelOpen && (
          <button onClick={toggleAgentPanel} className="p-1 rounded hover:bg-[var(--bg-tertiary)]" style={{ color: "var(--text-muted)" }}>
            <PanelRight size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b flex-shrink-0" style={{ borderColor: "var(--border)", background: "var(--bg-secondary)" }}>
        {(
          [
            { id: "scaffold" as Tab, icon: FileText, label: "Scaffold Builder" },
            { id: "citations" as Tab, icon: Search, label: "Citation Miner" },
            { id: "checker" as Tab, icon: ShieldAlert, label: "Argument Check" },
          ] as const
        ).map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className="flex items-center gap-1.5 px-4 py-2.5 text-[12px] font-medium transition-colors"
            style={{
              color: activeTab === id ? "var(--accent)" : "var(--text-muted)",
              borderBottom: activeTab === id ? "2px solid var(--accent)" : "2px solid transparent",
              marginBottom: -1,
            }}
          >
            <Icon size={13} strokeWidth={1.5} />
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="w-full max-w-screen-xl mx-auto px-6 md:px-12 py-8 flex flex-col min-h-full">

          {/* ── SCAFFOLD BUILDER ── */}
          {activeTab === "scaffold" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[15px] font-semibold mb-1" style={{ color: "var(--text-primary)" }}>Essay Scaffold Builder</h2>
                <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                  Enter your thesis and target length. The AI generates a full structural outline you can write into.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>Thesis Statement</label>
                <textarea
                  value={thesis}
                  onChange={(e) => setThesis(e.target.value)}
                  placeholder="Social media has fundamentally changed how teenagers form their identity..."
                  className="w-full px-3 py-2.5 text-[13px] outline-none resize-none"
                  style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)", minHeight: 72 }}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="micro-label">Essay Type</label>
                  <div className="flex flex-col gap-3">
                    <select
                      value={essayType}
                      onChange={(e) => setEssayType(e.target.value as EssayType)}
                      className="w-full px-4 py-3 rounded-lg border outline-none transition-colors focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
                      style={{ background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
                    >
                      {ESSAY_TYPES.map((type) => (
                        <option key={type.id} value={type.id}>{type.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="micro-label">Target Word Count</label>
                  <div className="flex flex-col gap-3">
                    <select
                      value={isCustomWordCount ? "custom" : wordCount}
                      onChange={(e) => {
                        if (e.target.value === "custom") {
                          setIsCustomWordCount(true);
                        } else {
                          setIsCustomWordCount(false);
                          setWordCount(parseInt(e.target.value));
                        }
                      }}
                      className="w-full px-4 py-3 rounded-lg border outline-none transition-colors focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
                      style={{ background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
                    >
                      {[500, 750, 1000, 1500, 2000, 3000].map((wc) => (
                        <option key={wc} value={wc}>{wc.toLocaleString()} words</option>
                      ))}
                      <option value="custom">Custom...</option>
                    </select>

                    {isCustomWordCount && (
                      <input
                        type="number"
                        min="1"
                        pattern="\d*"
                        placeholder="Enter exact word count"
                        value={wordCount}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "");
                          setWordCount(val ? parseInt(val) : "");
                        }}
                        onKeyDown={(e) => {
                          if (["e", "E", "+", "-", "."].includes(e.key)) {
                            e.preventDefault();
                          }
                        }}
                        className="w-full px-4 py-3 rounded-lg border outline-none transition-colors focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
                        style={{ background: "var(--bg-tertiary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
                      />
                    )}
                  </div>
                </div>
              </div>

              <div style={{ marginTop: "32px", marginBottom: "16px" }}>
                <button
                  onClick={handleGenerateScaffold}
                  disabled={!thesis.trim() || loadingScaffold}
                  className="primary-btn w-full text-[14px]"
                >
                  {loadingScaffold ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} strokeWidth={1.5} />}
                  {loadingScaffold ? "Generating..." : "Generate Scaffold"}
                </button>
              </div>

              {sections.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>Your Essay Structure</h3>
                    <div className="flex items-center gap-2">
                      <button onClick={copyScaffold} className="flex items-center gap-1 text-[11px] px-2 py-1 rounded" style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}>
                        {copied ? <Check size={11} strokeWidth={2} /> : <Copy size={11} strokeWidth={1.5} />}
                        {copied ? "Copied" : "Copy"}
                      </button>
                      <button onClick={handleSaveScaffoldAsNote} className="flex items-center gap-1 text-[11px] px-2 py-1 rounded" style={{ background: "var(--accent-subtle)", color: "var(--accent)", border: "1px solid var(--border)" }}>
                        <Download size={11} strokeWidth={1.5} />Save as Note
                      </button>
                    </div>
                  </div>
                  {sections.map((section, i) => (
                    <div key={i} className="p-4 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>{section.title}</p>
                          <p className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>{section.purpose}</p>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded-full flex-shrink-0" style={{ background: "var(--bg-tertiary)", color: "var(--text-muted)" }}>
                          {section.wordGuide}
                        </span>
                      </div>
                      <ul className="mt-2 space-y-1">
                        {section.points.map((point, j) => (
                          <li key={j} className="flex items-start gap-2 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                            <span className="flex-shrink-0 mt-1" style={{ color: "var(--accent)" }}>·</span>
                            {point}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {drafts.length > 0 && (
                <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                    Draft History ({drafts.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8 }}>
                    {drafts.map((d) => (
                      <div key={d.id}
                        onClick={() => setSelectedDraftIds(prev =>
                          prev.includes(d.id) ? prev.filter(x => x !== d.id) : [...prev.slice(-1), d.id])}
                        style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 6,
                                 background: selectedDraftIds.includes(d.id) ? 'var(--accent-subtle)' : 'var(--bg-tertiary)',
                                 border: `1px solid ${selectedDraftIds.includes(d.id) ? 'var(--accent)' : 'var(--border)'}`,
                                 cursor: 'pointer' }}>
                        <span style={{ fontSize: 12, flex: 1, color: 'var(--text-primary)' }}>{d.label}</span>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          {new Date(d.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                  {selectedDraftIds.length === 2 && (
                    <button onClick={runDiff} disabled={diffLoading}
                      style={{ width: '100%', padding: '7px 0', borderRadius: 6, background: 'var(--accent)',
                               border: 'none', color: 'white', fontSize: 13, fontWeight: 600, cursor: 'pointer', marginBottom: 8 }}>
                      {diffLoading ? 'Comparing...' : 'Compare Selected Drafts'}
                    </button>
                  )}
                  {diffResult && (
                    <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-hover)', border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                        Draft {diffResult.stronger_draft} is stronger
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>{diffResult.reason}</div>
                      {diffResult.what_was_gained && <div style={{ fontSize: 12, color: '#10B981' }}>+ {diffResult.what_was_gained}</div>}
                      {diffResult.what_was_lost && <div style={{ fontSize: 12, color: '#EF4444' }}>− {diffResult.what_was_lost}</div>}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── CITATION MINER ── */}
          {activeTab === "citations" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[15px] font-semibold mb-1" style={{ color: "var(--text-primary)" }}>Citation Miner</h2>
                <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                  Enter a claim or argument. The AI searches your notes for supporting evidence.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>Your Claim</label>
                <textarea
                  value={claim}
                  onChange={(e) => setClaim(e.target.value)}
                  placeholder="Spaced repetition improves long-term retention by 50% compared to massed practice..."
                  className="w-full px-3 py-2.5 text-[13px] outline-none resize-none"
                  style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)", minHeight: 72 }}
                />
              </div>

              <button
                onClick={handleFindCitations}
                disabled={!claim.trim() || loadingCitations}
                className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold rounded disabled:opacity-40"
                style={{ background: "var(--accent)", color: "white" }}
              >
                {loadingCitations ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} strokeWidth={1.5} />}
                {loadingCitations ? "Searching notes..." : "Find Evidence"}
              </button>

              {citations.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                    Evidence Found
                  </h3>
                  {citations.map((citation, i) => (
                    <div key={i} className="p-4 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", borderLeft: "3px solid var(--accent)" }}>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded" style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}>
                          {citation.source}
                        </span>
                      </div>
                      <p className="text-[13px] leading-relaxed" style={{ color: "var(--text-primary)" }}>{citation.excerpt}</p>
                      {citation.relevance !== citation.excerpt && (
                        <p className="text-[11px] mt-2 italic" style={{ color: "var(--text-secondary)" }}>{citation.relevance}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── ARGUMENT CHECKER ── */}
          {activeTab === "checker" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[15px] font-semibold mb-1" style={{ color: "var(--text-primary)" }}>Argument Quality Check</h2>
                <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                  Paste an argument or essay extract. The AI identifies logical fallacies, unsupported claims, and missing counterarguments.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>Your Argument</label>
                <textarea
                  value={argumentText}
                  onChange={(e) => setArgumentText(e.target.value)}
                  placeholder="Paste your argument, essay paragraph, or claim here..."
                  className="w-full px-3 py-2.5 text-[13px] outline-none resize-none"
                  style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", color: "var(--text-primary)", borderRadius: "var(--radius)", minHeight: 140, lineHeight: 1.6 }}
                />
              </div>

              <button
                onClick={handleCheckArgument}
                disabled={!argumentText.trim() || loadingChecker}
                className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold rounded disabled:opacity-40"
                style={{ background: "var(--accent)", color: "white" }}
              >
                {loadingChecker ? <Loader2 size={14} className="animate-spin" /> : <ShieldAlert size={14} strokeWidth={1.5} />}
                {loadingChecker ? "Analyzing..." : "Check Argument"}
              </button>

              {strengthSummary && (
                <div className="p-4 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                  <p className="text-[11px] uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--text-muted)" }}>Overall Assessment</p>
                  <p className="text-[13px] leading-relaxed" style={{ color: "var(--text-primary)" }}>{strengthSummary}</p>
                </div>
              )}

              {issues.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                    Issues Found ({issues.length})
                  </h3>
                  {issues.map((issue, i) => (
                    <div key={i} className="p-4 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", borderLeft: `3px solid ${SEVERITY_COLORS[issue.severity]}` }}>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: SEVERITY_COLORS[issue.severity] }}>
                          {issue.severity.toUpperCase()}
                        </span>
                        <span className="text-[11px] font-medium" style={{ color: "var(--text-secondary)" }}>
                          {ISSUE_LABELS[issue.type] || issue.type}
                        </span>
                      </div>
                      <p className="text-[13px] mb-2" style={{ color: "var(--text-primary)" }}>{issue.description}</p>
                      <div className="flex items-start gap-1.5 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                        <Sparkles size={12} strokeWidth={1.5} className="mt-0.5 flex-shrink-0" style={{ color: "var(--accent)" }} />
                        <span>{issue.suggestion}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
