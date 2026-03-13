"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { createClient } from "@/lib/supabase";
import { checkHealth, getBillingStatus, fetchDrawings, fetchNotes, fetchStudySessions } from "@/lib/api";
import Sidebar from "@/components/Sidebar";
import AgentPanel from "@/components/AgentPanel";
import Dashboard from "@/components/Dashboard";
import NoteEditor from "@/components/NoteEditor";
import LectureCapture from "@/components/LectureCapture";
import QuizView from "@/components/QuizView";
import PricingView from "@/components/PricingView";
import SettingsView from "@/components/SettingsView";
import KnowledgeGraph from "@/components/KnowledgeGraph";
import StudyPlanner from "@/components/StudyPlanner";
import Onboarding from "@/components/Onboarding";
import GlobalDropzone from "@/components/GlobalDropzone";
import EssayTools from "@/components/EssayTools";
import type { BillingStatus, UserProfile } from "@/lib/types";

export default function Home() {
  return (
    <Suspense fallback={
      <div className="flex h-screen w-screen items-center justify-center" style={{ background: "var(--bg-primary)" }}>
        <span className="text-[13px] font-bold tracking-[0.15em] uppercase" style={{ color: "var(--accent)" }}>Retenir</span>
      </div>
    }>
      <HomeInner />
    </Suspense>
  );
}

function HomeInner() {
  const activeView = useAppStore((s) => s.activeView);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const agentPanelOpen = useAppStore((s) => s.agentPanelOpen);
  const setServerOnline = useAppStore((s) => s.setServerOnline);
  const setBilling = useAppStore((s) => s.setBilling);
  const setUser = useAppStore((s) => s.setUser);
  const setNotes = useAppStore((s) => s.setNotes);
  const setStudySessions = useAppStore((s) => s.setStudySessions);
  const setDrawings = useAppStore((s) => s.setDrawings);
  const user = useAppStore((s) => s.user);
  const settings = useAppStore((s) => s.settings);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [dismissedCheckoutState, setDismissedCheckoutState] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const checkoutState = searchParams.get("checkout");
  const checkoutMsg = dismissedCheckoutState === checkoutState
    ? null
    : checkoutState === "success"
    ? "Payment successful! Your plan has been upgraded."
    : checkoutState === "cancel"
    ? "Checkout cancelled."
    : null;

  useEffect(() => {
    if (checkoutState === "success") {
      getBillingStatus()
        .then((data) => setBilling(data as unknown as BillingStatus))
        .catch(() => {});
      window.history.replaceState({}, "", "/");
    } else if (checkoutState === "cancel") {
      window.history.replaceState({}, "", "/");
    }
  }, [checkoutState, setBilling]);

  // Apply persisted theme on mount
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", settings.theme);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Load Supabase user
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        const meta = data.user.user_metadata;
        setUser({
          id: data.user.id,
          email: data.user.email || "",
          display_name: meta?.display_name || meta?.full_name || data.user.email?.split("@")[0] || "Student",
          avatar_url: meta?.avatar_url,
          plan_tier: "free",
          credits_remaining: 0,
          credits_monthly: 0,
          onboarding_complete: meta?.onboarding_complete ?? false,
        });
        if (!meta?.onboarding_complete) setShowOnboarding(true);
      }
      setAuthReady(true);
    });

    checkHealth()
      .then(() => setServerOnline(true))
      .catch(() => setServerOnline(false));

    getBillingStatus()
      .then((data) => {
        setBilling(data as unknown as BillingStatus);
        const billing = data as unknown as BillingStatus;
        const storeUser = useAppStore.getState().user;
        if (storeUser) {
          setUser({
            ...storeUser,
            plan_tier: (billing.tier || "free") as UserProfile["plan_tier"],
            credits_remaining: billing.credits_remaining ?? 0,
            credits_monthly: billing.credits_monthly ?? 0,
          });
        }
      })
      .catch(() => {});

    // Load persisted notes from backend
    fetchNotes()
      .then((data) => {
        setNotes(data.notes || []);
      })
      .catch(() => {});

    fetchStudySessions()
      .then((data) => {
        setStudySessions(data.sessions || []);
      })
      .catch(() => {});

    fetchDrawings()
      .then((data) => {
        setDrawings(data.drawings || []);
      })
      .catch(() => {});
  }, [setServerOnline, setBilling, setUser, setNotes, setStudySessions, setDrawings]);

  const handleOnboardingComplete = async () => {
    setShowOnboarding(false);
    // Mark onboarding complete in Supabase
    const supabase = createClient();
    await supabase.auth.updateUser({ data: { onboarding_complete: true } });
    if (user) {
      setUser({ ...user, onboarding_complete: true });
    }
  };

  if (!authReady) {
    return (
      <div className="flex h-screen w-screen items-center justify-center" style={{ background: "var(--bg-primary)" }}>
        <span className="text-[13px] font-bold tracking-[0.15em] uppercase" style={{ color: "var(--accent)" }}>
          Retenir
        </span>
      </div>
    );
  }

  if (showOnboarding) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  const renderMainContent = () => {
    switch (activeView) {
      case "dashboard":
        return <Dashboard />;
      case "editor":
        return <NoteEditor />;
      case "lecture":
        return <LectureCapture />;
      case "quiz":
        return <QuizView />;
      case "pricing":
        return <PricingView />;
      case "settings":
        return <SettingsView />;
      case "graph":
        return <KnowledgeGraph />;
      case "planner":
        return <StudyPlanner />;
      case "essay":
        return <EssayTools />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden" style={{ background: "var(--bg-primary)" }}>
      <GlobalDropzone />
      {checkoutMsg && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-lg text-sm font-medium shadow-lg animate-in fade-in slide-in-from-top-2"
          style={{ background: "var(--accent)", color: "#fff" }}
        >
          {checkoutMsg}
          <button className="ml-4 opacity-70 hover:opacity-100" onClick={() => setDismissedCheckoutState(checkoutState)}>✕</button>
        </div>
      )}
      {sidebarOpen && (
        <aside className="transition-panel flex-shrink-0" style={{ width: "var(--sidebar-width)" }}>
          <Sidebar />
        </aside>
      )}

      <main className="flex-1 flex flex-col overflow-hidden min-w-0 fade-in">
        {renderMainContent()}
      </main>

      {agentPanelOpen && (
        <aside className="transition-panel flex-shrink-0" style={{ width: "var(--agent-panel-width)" }}>
          <AgentPanel />
        </aside>
      )}
    </div>
  );
}
