"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { createClient } from "@/lib/supabase";
import { checkHealth, getBillingStatus, fetchDrawings, fetchNotes, fetchStudySessions, updateProfile } from "@/lib/api";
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
import { motion, AnimatePresence } from "motion/react";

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

  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [agentWidth, setAgentWidth] = useState(300);

  // Responsive sidebar collapse on smaller screens
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        if (useAppStore.getState().sidebarOpen) useAppStore.getState().toggleSidebar();
        if (useAppStore.getState().agentPanelOpen) useAppStore.getState().toggleAgentPanel();
      }
    };
    window.addEventListener("resize", handleResize);
    // Initial check
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, []);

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
        const name = meta?.display_name || meta?.full_name || data.user.email?.split("@")[0] || "Student";
        const avatar = meta?.avatar_url;

        setUser({
          id: data.user.id,
          email: data.user.email || "",
          display_name: name,
          avatar_url: avatar,
          plan_tier: "free",
          credits_remaining: 0,
          credits_monthly: 0,
          onboarding_complete: meta?.onboarding_complete ?? false,
        });

        // Sync profile to backend on login/app-load
        updateProfile({
          display_name: name,
          avatar_url: avatar
        }).catch(() => {});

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
    <div className="flex h-screen w-screen overflow-hidden app-shell" style={{ background: "var(--bg-primary)" }}>
      <GlobalDropzone />
      <AnimatePresence>
        {checkoutMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl text-sm font-medium shadow-lg"
            style={{ background: "var(--accent)", color: "#fff" }}
          >
            {checkoutMsg}
            <button className="ml-4 opacity-70 hover:opacity-100" onClick={() => setDismissedCheckoutState(checkoutState)}>✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: sidebarWidth, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="flex-shrink-0 relative overflow-hidden flex"
            style={{ maxWidth: "300px" }}
          >
            <div className="flex-1 w-full relative min-w-0" style={{ width: sidebarWidth }}>
              <Sidebar />
            </div>
            {/* Resizer */}
            <div
              className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize z-50 hover:bg-[var(--accent)] hover:opacity-50 transition-colors"
               onMouseDown={(e: React.MouseEvent) => {
                e.preventDefault();
                const startX = e.clientX;
                const startWidth = sidebarWidth;
                const onMouseMove = (moveEvent: MouseEvent) => {
                  const newWidth = Math.max(260, Math.min(300, startWidth + (moveEvent.clientX - startX)));
                  setSidebarWidth(newWidth);
                  // Optionally sync to CSS var if other components rely on it
                  document.documentElement.style.setProperty('--sidebar-width', `${newWidth}px`);
                };
                const onMouseUp = () => {
                  document.removeEventListener('mousemove', onMouseMove);
                  document.removeEventListener('mouseup', onMouseUp);
                };
                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 flex flex-col overflow-y-auto min-w-0 relative p-8">
        <div className="w-full max-w-screen-2xl mx-auto flex-1 flex flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="flex flex-col h-full w-full"
            >
              {renderMainContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <AnimatePresence initial={false}>
        {agentPanelOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: agentWidth, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="flex-shrink-0 relative overflow-hidden flex"
          >
            {/* Resizer for right panel (left edge) */}
            <div
              className="absolute left-0 top-0 bottom-0 w-2 cursor-col-resize z-50 hover:bg-[var(--accent)] hover:opacity-50 transition-colors"
               onMouseDown={(e: React.MouseEvent) => {
                e.preventDefault();
                const startX = e.clientX;
                const startWidth = agentWidth;
                const onMouseMove = (moveEvent: MouseEvent) => {
                  const newWidth = Math.max(300, Math.min(window.innerWidth * 0.5, startWidth - (moveEvent.clientX - startX)));
                  setAgentWidth(newWidth);
                  document.documentElement.style.setProperty('--agent-panel-width', `${newWidth}px`);
                };
                const onMouseUp = () => {
                  document.removeEventListener('mousemove', onMouseMove);
                  document.removeEventListener('mouseup', onMouseUp);
                };
                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
              }}
            />
            <div className="flex-1 w-full relative min-w-0" style={{ width: agentWidth }}>
              <AgentPanel />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
