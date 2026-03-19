"use client";

import { useState } from "react";
import { useAppStore } from "@/lib/store";
import { updateStudentProfile } from "@/lib/api";
import {
  BookOpen,
  GraduationCap,
  Beaker,
  Globe,
  Code,
  Pen,
  Calculator,
  Music,
  FileText,
  Mic,
  Brain,
  CalendarDays,
  ArrowRight,
  ArrowLeft,
  Check,
} from "lucide-react";

const SUBJECTS = [
  { id: "cs", label: "Computer Science", icon: Code },
  { id: "math", label: "Mathematics", icon: Calculator },
  { id: "science", label: "Sciences", icon: Beaker },
  { id: "humanities", label: "Humanities", icon: BookOpen },
  { id: "languages", label: "Languages", icon: Globe },
  { id: "arts", label: "Arts & Music", icon: Music },
  { id: "engineering", label: "Engineering", icon: Pen },
  { id: "medicine", label: "Medicine", icon: GraduationCap },
];

const STYLES = [
  { id: "visual", label: "Visual", desc: "Diagrams, graphs, mind maps" },
  { id: "reading", label: "Reading", desc: "Notes, highlights, summaries" },
  { id: "auditory", label: "Auditory", desc: "Lectures, discussions, podcasts" },
  { id: "kinesthetic", label: "Hands-on", desc: "Practice problems, labs" },
];

const FEATURES = [
  { id: "notes", label: "Smart Notes", desc: "AI-enhanced note-taking", icon: FileText },
  { id: "lecture", label: "Lecture Capture", desc: "Record & auto-transcribe", icon: Mic },
  { id: "quiz", label: "Quiz Generator", desc: "Test your knowledge", icon: GraduationCap },
  { id: "graph", label: "Knowledge Graph", desc: "Connect your ideas", icon: Brain },
];

const FIRST_ACTIONS = [
  { id: "editor", label: "Open the note studio", desc: "Best if you learn by reading, summarizing, and rewriting.", icon: FileText, styles: ["reading", "visual"] },
  { id: "lecture", label: "Start lecture capture", desc: "Best if you retain more from spoken explanations and recordings.", icon: Mic, styles: ["auditory"] },
  { id: "quiz", label: "Run a quick quiz", desc: "Best if you learn by retrieval practice and active recall.", icon: Brain, styles: ["kinesthetic"] },
  { id: "planner", label: "Build a study plan", desc: "Best if you need a first structured week instead of another blank page.", icon: CalendarDays, styles: ["visual", "reading", "auditory", "kinesthetic"] },
] as const satisfies ReadonlyArray<{
  id: "editor" | "lecture" | "quiz" | "planner";
  label: string;
  desc: string;
  icon: typeof FileText;
  styles: readonly string[];
}>;

interface OnboardingProps {
  onComplete: () => void;
}

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [style, setStyle] = useState<string>("");
  const [firstAction, setFirstAction] = useState<string>("");
  const [tosAccepted, setTosAccepted] = useState(false);
  const user = useAppStore((s) => s.user);
  const setActiveView = useAppStore((s) => s.setActiveView);
  const displayName = user?.display_name || "there";

  const toggleSubject = (id: string) => {
    setSubjects((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);
  };

  const recommendedAction = FIRST_ACTIONS.find((action) => action.styles.some((candidate) => candidate === style))?.id || "editor";
  const selectedAction = firstAction || recommendedAction;
  const canNext = step === 0 ? subjects.length > 0 && tosAccepted : step === 1 ? !!style : step === 2 ? !!selectedAction : true;

  const handleComplete = () => {
    updateStudentProfile({
      subjects,
      learning_preferences: {
        style,
        first_action: selectedAction,
        onboarding_completed_at: new Date().toISOString(),
      },
    }).catch(() => {});
    setActiveView(selectedAction as "editor" | "lecture" | "quiz" | "planner");
    onComplete();
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg-primary)" }}>
      <div className="w-full max-w-lg px-6">
        {/* ── Progress ───────────────────── */}
        <div className="flex items-center gap-1.5 mb-10">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[3px] flex-1 rounded-full transition-all"
              style={{ background: i <= step ? "var(--accent)" : "var(--border)" }}
            />
          ))}
        </div>

        {/* ── Step 0: Subjects ───────────── */}
        {step === 0 && (
          <div className="fade-in">
            <h2 className="text-[22px] font-semibold mb-1" style={{ color: "var(--text-primary)", letterSpacing: "-0.02em" }}>
              Hey {displayName}, what do you study?
            </h2>
            <p className="text-[13px] mb-8" style={{ color: "var(--text-secondary)" }}>
              Pick your subjects so we can tailor your experience.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SUBJECTS.map(({ id, label, icon: Icon }) => {
                const sel = subjects.includes(id);
                return (
                  <button
                    key={id}
                    onClick={() => toggleSubject(id)}
                    className="flex items-center gap-2.5 p-3 rounded-lg text-left transition-all"
                    style={{
                      background: sel ? "var(--accent-subtle)" : "var(--bg-secondary)",
                      border: `1px solid ${sel ? "var(--accent)" : "var(--border)"}`,
                      color: sel ? "var(--text-primary)" : "var(--text-secondary)",
                    }}
                  >
                    <Icon size={16} strokeWidth={1.5} style={{ color: sel ? "var(--accent)" : "var(--text-muted)" }} />
                    <span className="text-[13px] font-medium">{label}</span>
                    {sel && <Check size={14} strokeWidth={2} className="ml-auto" style={{ color: "var(--accent)" }} />}
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex items-start gap-3 p-4 rounded-xl" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
              <button 
                onClick={() => setTosAccepted(!tosAccepted)}
                className="w-5 h-5 mt-0.5 rounded border flex items-center justify-center transition-colors flex-shrink-0"
                style={{ 
                  background: tosAccepted ? "var(--accent)" : "transparent",
                  borderColor: tosAccepted ? "var(--accent)" : "var(--border)"
                }}
              >
                {tosAccepted && <Check size={14} strokeWidth={3} style={{ color: "var(--bg-primary)" }} />}
              </button>
              <div className="flex-1">
                <p className="text-[13px] font-medium" style={{ color: "var(--text-primary)" }}>
                  I agree to the <a href="/terms" target="_blank" className="underline hover:opacity-80" style={{ color: "var(--accent)" }}>Terms of Service</a> & Privacy Policy
                </p>
                <p className="text-[11px] mt-1" style={{ color: "var(--text-muted)" }}>
                  You must agree to these terms to use Retenir.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Step 1: Learning style ────── */}
        {step === 1 && (
          <div className="fade-in">
            <h2 className="text-[22px] font-semibold mb-1" style={{ color: "var(--text-primary)", letterSpacing: "-0.02em" }}>
              How do you learn best?
            </h2>
            <p className="text-[13px] mb-8" style={{ color: "var(--text-secondary)" }}>
              We&apos;ll prioritize features that match your style.
            </p>
            <div className="space-y-2">
              {STYLES.map(({ id, label, desc }) => {
                const sel = style === id;
                return (
                  <button
                    key={id}
                    onClick={() => setStyle(id)}
                    className="w-full flex items-center gap-3 p-3.5 rounded-lg text-left transition-all"
                    style={{
                      background: sel ? "var(--accent-subtle)" : "var(--bg-secondary)",
                      border: `1px solid ${sel ? "var(--accent)" : "var(--border)"}`,
                    }}
                  >
                    <div className="w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                      style={{ borderColor: sel ? "var(--accent)" : "var(--border)" }}>
                      {sel && <div className="w-2 h-2 rounded-full" style={{ background: "var(--accent)" }} />}
                    </div>
                    <div>
                      <p className="text-[13px] font-medium" style={{ color: "var(--text-primary)" }}>{label}</p>
                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>{desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Step 2: First action ───────── */}
        {step === 2 && (
          <div className="fade-in">
            <h2 className="text-[22px] font-semibold mb-1" style={{ color: "var(--text-primary)", letterSpacing: "-0.02em" }}>
              Start with something concrete
            </h2>
            <p className="text-[13px] mb-8" style={{ color: "var(--text-secondary)" }}>
              Pick the first workspace Retenir should open for you. We&apos;ll save it as your default starting point.
            </p>
            <div className="space-y-2">
              {FIRST_ACTIONS.map(({ id, label, desc, icon: Icon }) => {
                const selected = selectedAction === id;
                const recommended = recommendedAction === id;
                return (
                <button
                  key={id}
                  onClick={() => setFirstAction(id)}
                  className="w-full flex items-center gap-3 p-3.5 rounded-lg text-left transition-all"
                  style={{
                    background: selected ? "var(--accent-subtle)" : "var(--bg-secondary)",
                    border: `1px solid ${selected ? "var(--accent)" : "var(--border)"}`,
                  }}
                >
                  <div className="p-2 rounded-lg" style={{ background: "var(--accent-subtle)" }}>
                    <Icon size={18} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[13px] font-medium" style={{ color: "var(--text-primary)" }}>{label}</p>
                      {recommended && (
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]" style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}>
                          Recommended
                        </span>
                      )}
                    </div>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>{desc}</p>
                  </div>
                  {selected && <Check size={16} strokeWidth={2} style={{ color: "var(--accent)" }} />}
                </button>
              );})}
            </div>

            <div className="mt-6 rounded-xl p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
              <p className="text-[11px] uppercase tracking-[0.12em] mb-2" style={{ color: "var(--text-muted)" }}>
                What unlocks after onboarding
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {FEATURES.map(({ id, label, desc, icon: Icon }) => (
                  <div
                    key={id}
                    className="flex items-center gap-3 p-3 rounded-lg"
                    style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}
                  >
                    <Icon size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                    <div>
                      <p className="text-[12px] font-medium" style={{ color: "var(--text-primary)" }}>{label}</p>
                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Navigation ─────────────────── */}
        <div className="flex items-center justify-between mt-10">
          {step > 0 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="flex items-center gap-1 text-[13px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              <ArrowLeft size={14} strokeWidth={1.5} /> Back
            </button>
          ) : <div />}

          <button
            onClick={() => step < 2 ? setStep(step + 1) : handleComplete()}
            disabled={!canNext}
            className="flex items-center gap-1.5 px-5 py-2.5 text-[13px] font-medium rounded-lg transition-colors disabled:opacity-40"
            style={{ background: "var(--accent)", color: "#fff" }}
          >
            {step < 2 ? (
              <>Continue <ArrowRight size={14} strokeWidth={1.5} /></>
            ) : (
              <>Get started <ArrowRight size={14} strokeWidth={1.5} /></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
