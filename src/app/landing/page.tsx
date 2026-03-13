"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Mic, FileText, Brain, Zap, BookOpen, CalendarDays,
  ArrowRight, Check, ArrowUpRight,
} from "lucide-react";

// ─── Design tokens ─────────────────────────────────────────────────────────────
const BG      = "#080808";
const SURFACE = "#0F0F0F";
const CARD    = "#111111";
const BORDER  = "#222222";
const ACCENT  = "#7C5CFC";
const GLOW    = "rgba(124,92,252,0.15)";
const T1      = "#FFFFFF";
const T2      = "rgba(255,255,255,0.5)";
const T3      = "rgba(255,255,255,0.22)";

const MARQUEE_ITEMS = [
  "Live Transcription", "Smart Notes", "Auto Quiz",
  "Knowledge Graph", "Study Planner", "AI Chat",
  "PDF Analysis", "Spaced Repetition", "Custom Workspaces",
];

const STEPS = [
  {
    num: "01", sub: "RECORD OR IMPORT", title: "Capture",
    desc: "Drop into any lecture and hit record. Retenir transcribes in real-time — or import PDFs, slides, and papers.",
  },
  {
    num: "02", sub: "AI DOES THE WORK", title: "Process",
    desc: "Your content is chunked, embedded, and turned into smart notes, flashcards, and a searchable knowledge graph.",
  },
  {
    num: "03", sub: "STUDY WITH CONFIDENCE", title: "Master",
    desc: "Auto-generated quizzes surface weak spots. The knowledge graph shows how ideas connect across your whole course.",
  },
];

const FEATURES = [
  { icon: Mic,         title: "Live Lecture Capture",  desc: "Real-time transcription with speaker context. Every word timestamped and searchable." },
  { icon: FileText,    title: "Smart Notes",            desc: "Context-aware summaries with key concepts highlighted. Not an outline — a study guide." },
  { icon: Brain,       title: "Knowledge Graph",        desc: "Visualise how ideas connect across weeks. See the thread from Week 1 to your exam topic." },
  { icon: Zap,         title: "Auto Quiz",              desc: "Flashcards and practice questions from your own notes. Spaced repetition built in." },
  { icon: CalendarDays,title: "Study Planner",          desc: "Exam-aware scheduling. Weighted by how much you've struggled with each topic." },
  { icon: BookOpen,    title: "AI Chat",                desc: "Ask anything about your workspace. Gets answers from your notes, not the internet." },
];

type PlanDisplay = { name: string; price: string; period: string; credits: string; features: string[]; cta: string; popular: boolean };

// Static fallback — used while API is loading or when backend is offline
const PLANS_FALLBACK: PlanDisplay[] = [
  {
    name: "Free",      price: "0",  period: "",    credits: "15 credits / month",
    features: ["Smart notes", "5 lecture captures", "Basic quiz", "1 workspace"],
    cta: "Get started", popular: false,
  },
  {
    name: "Core",      price: "18", period: "/mo", credits: "100 credits / month",
    features: ["Everything in Free", "Unlimited workspaces", "Knowledge graph", "Priority processing"],
    cta: "Start Core", popular: false,
  },
  {
    name: "Student",   price: "28", period: "/mo", credits: "200 credits / month",
    features: ["Everything in Core", "PDF batch import", "Study planner", "Export to Anki / Notion"],
    cta: "Start Student", popular: true,
  },
  {
    name: "Unlimited", price: "45", period: "/mo", credits: "Unlimited",
    features: ["Everything in Student", "Unlimited credits", "Early-access features", "Priority support"],
    cta: "Go Unlimited", popular: false,
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<PlanDisplay[]>(PLANS_FALLBACK);
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  useEffect(() => {
    fetch(`${apiBase}/api/v1/billing/plans`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (!data?.plans) return;
        const mapped: PlanDisplay[] = (data.plans as Record<string, unknown>[]).map((p) => ({
          name: p.name as string,
          price: String(p.price_monthly ?? 0),
          period: (p.price_monthly as number) > 0 ? "/mo" : "",
          credits: p.credits_monthly == null ? "Unlimited" : `${p.credits_monthly} credits / month`,
          features: (p.features as string[]) || [],
          cta: p.id === "free" ? "Get started" : p.id === "unlimited" ? "Go Unlimited" : `Start ${p.name as string}`,
          popular: p.id === data.recommended,
        }));
        setPlans(mapped);
      })
  }, [apiBase]);

  return (
    <div style={{ background: BG, color: T1, fontFamily: "system-ui,-apple-system,sans-serif", overflowX: "hidden" }}>

      {/* ── Grain overlay ──────────────────────────────────────────────────── */}
      <div aria-hidden style={{
        position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
        opacity: 0.03,
      }} />

      {/* ── Nav ────────────────────────────────────────────────────────────── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 50,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 clamp(20px,5vw,48px)", height: "56px",
        background: "rgba(8,8,8,0.82)", backdropFilter: "blur(14px)",
        borderBottom: `1px solid ${BORDER}`,
      }}>
        <span style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: ACCENT }}>
          Retenir
        </span>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <button
            onClick={() => router.push("/login")}
            style={{ fontSize: "13px", color: T2, padding: "6px 14px", background: "transparent", border: "none", cursor: "pointer", borderRadius: "8px" }}
          >
            Log in
          </button>
          <button
            onClick={() => router.push("/signup")}
            style={{ fontSize: "13px", fontWeight: 600, padding: "7px 16px", borderRadius: "8px", background: ACCENT, color: "#fff", border: "none", cursor: "pointer" }}
          >
            Get started
          </button>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section style={{
        position: "relative", minHeight: "92vh",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        padding: "100px clamp(20px,5vw,48px) 80px", textAlign: "center",
      }}>
        {/* ambient glow */}
        <div aria-hidden style={{
          position: "absolute", width: "700px", height: "700px", borderRadius: "50%",
          background: `radial-gradient(circle, ${GLOW} 0%, transparent 65%)`,
          top: "50%", left: "50%", transform: "translate(-50%,-56%)", pointerEvents: "none",
        }} />

        {/* badge */}
        <div style={{
          display: "inline-flex", alignItems: "center", gap: "6px",
          padding: "5px 14px", borderRadius: "100px",
          fontSize: "10px", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase",
          color: ACCENT, background: "rgba(124,92,252,0.1)", border: "1px solid rgba(124,92,252,0.22)",
          marginBottom: "44px",
        }}>
          <Zap size={11} strokeWidth={2} /> AI Study OS
        </div>

        {/* headline */}
        <h1 style={{
          fontSize: "clamp(46px,8vw,96px)", fontWeight: 800,
          lineHeight: 0.92, letterSpacing: "-0.045em",
          marginBottom: "32px", maxWidth: "960px",
        }}>
          Study harder.<br />
          <span style={{ color: ACCENT }}>Remember</span>{" "}
          <span style={{ color: T2 }}>everything.</span>
        </h1>

        {/* sub */}
        <p style={{ fontSize: "clamp(15px,1.8vw,18px)", color: T2, maxWidth: "460px", lineHeight: 1.65, marginBottom: "52px" }}>
          Record lectures, generate notes, quiz yourself, and build a knowledge graph — all in one workspace.
        </p>

        {/* CTA row */}
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center" }}>
          <button
            onClick={() => router.push("/signup")}
            style={{ display: "flex", alignItems: "center", gap: "8px", padding: "14px 30px", fontSize: "14px", fontWeight: 700, borderRadius: "10px", background: ACCENT, color: "#fff", border: "none", cursor: "pointer", letterSpacing: "-0.01em" }}
          >
            Start for free <ArrowRight size={16} strokeWidth={2.5} />
          </button>
          <button
            onClick={() => router.push("/login")}
            style={{ padding: "14px 30px", fontSize: "14px", fontWeight: 500, borderRadius: "10px", background: "transparent", color: T2, border: `1px solid ${BORDER}`, cursor: "pointer" }}
          >
            Sign in
          </button>
        </div>

        <p style={{ marginTop: "36px", fontSize: "11px", color: T3, letterSpacing: "0.06em" }}>
          Free plan · No credit card required
        </p>
      </section>

      {/* ── Marquee belt ───────────────────────────────────────────────────── */}
      <div style={{ borderTop: `1px solid ${BORDER}`, borderBottom: `1px solid ${BORDER}`, padding: "16px 0", overflow: "hidden" }}>
        <div style={{ display: "flex", width: "max-content", animation: "marquee 28s linear infinite" }}>
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span key={i} style={{
              display: "inline-flex", alignItems: "center", gap: "24px",
              padding: "0 24px", fontSize: "11px", fontWeight: 600,
              letterSpacing: "0.12em", textTransform: "uppercase", color: T3, whiteSpace: "nowrap",
            }}>
              {item}
              <span style={{ display: "inline-block", width: "3px", height: "3px", borderRadius: "50%", background: ACCENT, opacity: 0.5 }} />
            </span>
          ))}
        </div>
        <style>{`@keyframes marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}`}</style>
      </div>

      {/* ── How It Works ───────────────────────────────────────────────────── */}
      <section style={{ padding: "120px clamp(20px,5vw,64px)", maxWidth: "1280px", margin: "0 auto" }}>
        <div style={{ marginBottom: "72px" }}>
          <p style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: ACCENT, marginBottom: "16px" }}>
            How it works
          </p>
          <h2 style={{ fontSize: "clamp(28px,4vw,54px)", fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.05, maxWidth: "620px" }}>
            From lecture to mastery<br />
            <span style={{ color: T2, fontWeight: 400 }}>in three steps.</span>
          </h2>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: "1px", background: BORDER, borderRadius: "14px", overflow: "hidden" }}>
          {STEPS.map((step, i) => (
            <div key={i} style={{ padding: "52px 44px", background: BG, position: "relative", overflow: "hidden" }}>
              {/* watermark number */}
              <div aria-hidden style={{
                position: "absolute", top: "-16px", right: "16px",
                fontSize: "128px", fontWeight: 900, lineHeight: 1, letterSpacing: "-0.06em",
                color: "rgba(255,255,255,0.022)", userSelect: "none", pointerEvents: "none",
              }}>
                {step.num}
              </div>
              <p style={{ fontSize: "9px", fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: ACCENT, marginBottom: "24px" }}>
                {step.num} / {step.sub}
              </p>
              <h3 style={{ fontSize: "30px", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "16px" }}>
                {step.title}
              </h3>
              <p style={{ fontSize: "14px", color: T2, lineHeight: 1.7, maxWidth: "280px" }}>
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Feature Grid ───────────────────────────────────────────────────── */}
      <section style={{ background: SURFACE, borderTop: `1px solid ${BORDER}`, borderBottom: `1px solid ${BORDER}`, padding: "100px clamp(20px,5vw,64px)" }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
          <div style={{ marginBottom: "64px" }}>
            <p style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: ACCENT, marginBottom: "14px" }}>
              Features
            </p>
            <h2 style={{ fontSize: "clamp(26px,4vw,50px)", fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.05 }}>
              Everything a student needs.<br />
              <span style={{ color: T2, fontWeight: 400 }}>Nothing they don&apos;t.</span>
            </h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))" }}>
            {FEATURES.map(({ icon: Icon, title, desc }, i) => (
              <FeatureCard key={i} Icon={Icon} title={title} desc={desc} col={i % 3} row={Math.floor(i / 3)} total={FEATURES.length} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ────────────────────────────────────────────────────────── */}
      <section style={{ padding: "120px clamp(20px,5vw,64px)", maxWidth: "1280px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "72px" }}>
          <p style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: ACCENT, marginBottom: "16px" }}>
            Pricing
          </p>
          <h2 style={{ fontSize: "clamp(28px,4vw,54px)", fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.05 }}>
            Invest in your grades.
          </h2>
          <p style={{ marginTop: "16px", fontSize: "15px", color: T2 }}>7-day free trial on all paid plans.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: "12px" }}>
          {plans.map((plan, i) => (
            <div key={i} style={{
              position: "relative", padding: "32px 26px", borderRadius: "12px",
              border: plan.popular ? `1px solid ${ACCENT}` : `1px solid ${BORDER}`,
              background: plan.popular ? "rgba(124,92,252,0.07)" : CARD,
              display: "flex", flexDirection: "column",
            }}>
              {plan.popular && (
                <div style={{
                  position: "absolute", top: "-11px", left: "50%", transform: "translateX(-50%)",
                  fontSize: "9px", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase",
                  color: "#fff", background: ACCENT, padding: "4px 12px", borderRadius: "100px", whiteSpace: "nowrap",
                }}>
                  Most popular
                </div>
              )}

              <p style={{ fontSize: "12px", fontWeight: 600, letterSpacing: "0.06em", color: T2, marginBottom: "12px" }}>
                {plan.name}
              </p>
              <div style={{ display: "flex", alignItems: "baseline", gap: "3px", marginBottom: "6px" }}>
                <span style={{ fontSize: "44px", fontWeight: 900, letterSpacing: "-0.045em" }}>${plan.price}</span>
                <span style={{ fontSize: "14px", color: T2 }}>{plan.period}</span>
              </div>
              <p style={{ fontSize: "11px", color: T3, marginBottom: "24px" }}>{plan.credits}</p>

              <div style={{ flex: 1, marginBottom: "24px" }}>
                {plan.features.map((f, j) => (
                  <div key={j} style={{ display: "flex", alignItems: "flex-start", gap: "10px", marginBottom: "11px" }}>
                    <Check size={13} strokeWidth={2.5} color={ACCENT} style={{ flexShrink: 0, marginTop: "1px" }} />
                    <span style={{ fontSize: "13px", color: T2, lineHeight: 1.4 }}>{f}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => router.push("/signup")}
                style={{
                  width: "100%", padding: "11px 0", fontSize: "13px", fontWeight: 600,
                  borderRadius: "8px", cursor: "pointer", letterSpacing: "-0.01em",
                  background: plan.popular ? ACCENT : "transparent",
                  color: plan.popular ? "#fff" : T2,
                  border: plan.popular ? "none" : `1px solid ${BORDER}`,
                }}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>

        <p style={{ textAlign: "center", marginTop: "28px", fontSize: "12px", color: T3 }}>
          All plans include smart notes · lecture capture · quiz generation · No hidden fees
        </p>
      </section>

      {/* ── Pull quote / final CTA ──────────────────────────────────────────── */}
      <section style={{
        textAlign: "center", padding: "110px clamp(20px,5vw,48px)",
        borderTop: `1px solid ${BORDER}`, background: SURFACE, position: "relative", overflow: "hidden",
      }}>
        <div aria-hidden style={{
          position: "absolute", width: "600px", height: "400px", borderRadius: "50%",
          background: `radial-gradient(circle, ${GLOW} 0%, transparent 65%)`,
          top: "-60px", left: "50%", transform: "translateX(-50%)", pointerEvents: "none",
        }} />
        <p style={{ fontSize: "clamp(22px,4vw,46px)", fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.15, maxWidth: "680px", margin: "0 auto 40px" }}>
          &ldquo;Built for students who are{" "}
          <span style={{ color: ACCENT }}>serious</span>{" "}
          <span style={{ color: T2 }}>about learning.&rdquo;</span>
        </p>
        <button
          onClick={() => router.push("/signup")}
          style={{ display: "inline-flex", alignItems: "center", gap: "8px", padding: "14px 32px", fontSize: "14px", fontWeight: 700, borderRadius: "10px", background: ACCENT, color: "#fff", border: "none", cursor: "pointer" }}
        >
          Start for free <ArrowUpRight size={16} strokeWidth={2.5} />
        </button>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <footer style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        flexWrap: "wrap", gap: "16px",
        padding: "32px clamp(20px,5vw,48px)",
        borderTop: `1px solid ${BORDER}`,
      }}>
        <span style={{ fontSize: "11px", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: ACCENT }}>
          Retenir
        </span>
        <div style={{ display: "flex", gap: "24px" }}>
          {["Privacy", "Terms", "Contact"].map(l => (
            <a key={l} href="#" style={{ fontSize: "12px", color: T3, textDecoration: "none" }}>{l}</a>
          ))}
        </div>
        <p style={{ fontSize: "12px", color: T3 }}>© 2025 Retenir</p>
      </footer>

    </div>
  );
}

// ─── Feature card with hover ───────────────────────────────────────────────────
function FeatureCard({ Icon, title, desc, col, row, total }: {
  Icon: React.ElementType; title: string; desc: string; col: number; row: number; total: number;
}) {
  const cols = 3;
  const rows = Math.ceil(total / cols);
  const isLastRow = row === rows - 1;
  const isLastCol = col === cols - 1;
  return (
    <div
      style={{
        padding: "36px 32px",
        background: CARD,
        borderRight: !isLastCol ? `1px solid ${BORDER}` : "none",
        borderBottom: !isLastRow ? `1px solid ${BORDER}` : "none",
        transition: "background 0.18s",
        cursor: "default",
      }}
      onMouseEnter={e => (e.currentTarget.style.background = "#161616")}
      onMouseLeave={e => (e.currentTarget.style.background = CARD)}
    >
      <div style={{
        width: "42px", height: "42px", borderRadius: "10px",
        background: "rgba(124,92,252,0.1)", display: "flex", alignItems: "center", justifyContent: "center",
        marginBottom: "20px",
      }}>
        <Icon size={20} strokeWidth={1.5} color={ACCENT} />
      </div>
      <h3 style={{ fontSize: "15px", fontWeight: 700, letterSpacing: "-0.01em", marginBottom: "10px" }}>{title}</h3>
      <p style={{ fontSize: "13px", color: T2, lineHeight: 1.65 }}>{desc}</p>
    </div>
  );
}
