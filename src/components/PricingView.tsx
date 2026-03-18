"use client";

import { useState, useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { getPlans, subscribeTier, getTopups, purchaseTopup, createStripeCheckout, createStripePortal } from "@/lib/api";
import type { BillingStatus } from "@/lib/types";
import { getBillingStatus } from "@/lib/api";
import {
  CreditCard,
  PanelLeft,
  PanelRight,
  Check,
  Star,
  Zap,
  Crown,
  Loader2,
} from "lucide-react";

interface PlanData {
  id: string;
  name: string;
  price_monthly: number;
  credits_monthly: number | null;
  features: string[];
  per_credit_display?: string;
}

interface TopupData {
  index: number;
  credits: number;
  price: number;
  per_credit: string;
  label: string;
  warning?: string;
}

const TIER_ICONS: Record<string, typeof Star> = {
  free: Star,
  core: Zap,
  student: CreditCard,
  unlimited: Crown,
};

const TIER_COLORS: Record<string, string> = {
  free: "var(--text-muted)",
  core: "var(--accent)",
  student: "var(--accent)",
  unlimited: "var(--accent)",
};

export default function PricingView() {
  const billing = useAppStore((s) => s.billing);
  const setBilling = useAppStore((s) => s.setBilling);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const agentPanelOpen = useAppStore((s) => s.agentPanelOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const toggleAgentPanel = useAppStore((s) => s.toggleAgentPanel);

  const [plans, setPlans] = useState<PlanData[]>([]);
  const [recommended, setRecommended] = useState("");
  const [topups, setTopups] = useState<TopupData[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState<string | null>(null);
  const [purchasing, setPurchasing] = useState<number | null>(null);
  const [savingsMsg, setSavingsMsg] = useState("");
  const [comingSoon, setComingSoon] = useState(false);

  useEffect(() => {
    Promise.all([getPlans(), getTopups()])
      .then(([plansRes, topupsRes]) => {
        const pr = plansRes as unknown as { plans: PlanData[]; recommended: string; topup_comparison?: { savings_message?: string } };
        const tr = topupsRes as unknown as { packs: TopupData[] };
        setPlans(pr.plans);
        setRecommended(pr.recommended);
        setSavingsMsg(pr.topup_comparison?.savings_message || "");
        setTopups(tr.packs);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSubscribe = async (tier: string) => {
    setSubscribing(tier);
    try {
      const { checkout_url } = await createStripeCheckout("subscription", tier);
      window.location.assign(checkout_url);
    } catch {
      // Stripe not configured — subscriptions not yet available
      setComingSoon(true);
    } finally {
      setSubscribing(null);
    }
  };

  const handleTopup = async (idx: number) => {
    setPurchasing(idx);
    try {
      const { checkout_url } = await createStripeCheckout("topup", undefined, idx);
      window.location.assign(checkout_url);
    } catch {
      // Stripe not configured — top-ups not yet available
      setComingSoon(true);
    } finally {
      setPurchasing(null);
    }
  };

  const handleManageSubscription = async () => {
    try {
      const { portal_url } = await createStripePortal();
      window.location.assign(portal_url);
    } catch { /* portal not available */ }
  };

  const currentTier = billing?.tier;

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--bg-primary)" }}>
      {/* Header */}
      <div
        className="flex items-center justify-between px-6 h-11 border-b flex-shrink-0"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="flex items-center gap-3">
          {!sidebarOpen && (
            <button onClick={toggleSidebar} className="p-1 rounded" style={{ color: "var(--text-muted)" }}>
              <PanelLeft size={16} strokeWidth={1.5} />
            </button>
          )}
          <CreditCard size={16} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
          <span className="text-xs font-semibold tracking-wide uppercase" style={{ color: "var(--text-muted)" }}>
            Plans & Credits
          </span>
        </div>
        {!agentPanelOpen && (
          <button onClick={toggleAgentPanel} className="p-1 rounded" style={{ color: "var(--text-muted)" }}>
            <PanelRight size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="w-full max-w-screen-2xl mx-auto px-8 md:px-12 py-10">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 size={20} className="animate-spin" style={{ color: "var(--accent)" }} />
            </div>
          ) : (
            <>
              {/* Coming Soon Banner */}
              {comingSoon && (
                <div
                  className="mb-6 px-4 py-3 text-[12px] flex items-center justify-between"
                  style={{ background: "var(--accent-subtle)", border: "1px solid var(--accent)", borderRadius: "var(--radius)", color: "var(--accent)" }}
                >
                  <span>⚡ Subscriptions &amp; top-ups are <strong>coming soon</strong>. Payment is not available yet.</span>
                  <button onClick={() => setComingSoon(false)} style={{ color: "var(--accent)", background: "transparent", border: "none", cursor: "pointer", fontSize: "14px" }}>✕</button>
                </div>
              )}

              {/* Header */}
              <div className="text-center mb-10">
                <h2 className="text-xl font-semibold mb-1" style={{ color: "var(--text-primary)", letterSpacing: "-0.01em" }}>
                  Choose Your Plan
                </h2>
                <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                  Unlock the full power of AI-assisted studying
                </p>
                <p className="text-[11px] mt-1" style={{ color: "var(--warning)" }}>
                  Subscriptions coming soon — payments are not active yet.
                </p>
              </div>

              {/* Plan Cards */}
              <div className="grid grid-cols-2 gap-3 mb-10">
                {plans.map((plan) => {
                  const Icon = TIER_ICONS[plan.id] || Star;
                  const color = TIER_COLORS[plan.id] || "var(--accent)";
                  const isCurrent = plan.id === currentTier;
                  const isRec = plan.id === recommended;

                  return (
                    <div
                      key={plan.id}
                      className="relative p-5 border flex flex-col"
                      style={{
                        background: "var(--bg-secondary)",
                        borderColor: isRec ? "var(--accent)" : "var(--border)",
                        borderRadius: "var(--radius)",
                      }}
                    >
                      {isRec && (
                        <span
                          className="absolute -top-2.5 left-4 px-2 py-0.5 text-[9px] font-bold tracking-widest uppercase"
                          style={{ background: "var(--accent)", color: "white", borderRadius: "var(--radius)" }}
                        >
                          Best Value
                        </span>
                      )}

                      <div className="flex items-center gap-2 mb-3">
                        <Icon size={14} strokeWidth={1.5} style={{ color }} />
                        <span className="font-semibold text-[13px]" style={{ color: "var(--text-primary)" }}>
                          {plan.name}
                        </span>
                      </div>

                      <div className="text-2xl font-bold mb-0.5" style={{ color: "var(--text-primary)" }}>
                        {plan.price_monthly === 0 ? (
                          "Free"
                        ) : (
                          <>
                            ${plan.price_monthly}
                            <span className="text-[11px] font-normal ml-1" style={{ color: "var(--text-muted)" }}>
                              /mo
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-[11px] mb-4" style={{ color: "var(--text-muted)" }}>
                        {plan.credits_monthly == null
                          ? "Unlimited credits"
                          : `${plan.credits_monthly} credits/month`}
                        {plan.per_credit_display && plan.per_credit_display !== "N/A" && (
                          <> · {plan.per_credit_display}</>
                        )}
                      </p>

                      <ul className="flex-1 space-y-1.5 mb-4">
                        {plan.features.map((f: string, i: number) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-[11px]"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            <Check size={11} className="mt-0.5 flex-shrink-0" strokeWidth={2} style={{ color: "var(--accent)" }} />
                            {f}
                          </li>
                        ))}
                      </ul>

                      <button
                        onClick={() => !isCurrent && handleSubscribe(plan.id)}
                        disabled={isCurrent || subscribing === plan.id}
                        className="w-full py-2 text-[12px] font-semibold transition-colors"
                        style={{
                          background: isCurrent ? "var(--bg-tertiary)" : isRec ? "var(--accent)" : "var(--bg-elevated)",
                          color: isCurrent ? "var(--text-muted)" : isRec ? "white" : "var(--text-primary)",
                          cursor: isCurrent ? "default" : "pointer",
                          opacity: subscribing === plan.id ? 0.6 : 1,
                          borderRadius: "var(--radius)",
                        }}
                      >
                        {subscribing === plan.id
                          ? "..."
                          : isCurrent
                          ? "Current Plan"
                          : isRec
                          ? "Upgrade"
                          : plan.price_monthly > 0
                          ? "Select"
                          : "Downgrade"}
                      </button>
                    </div>
                  );
                })}
              </div>

              {savingsMsg && (
                <p className="text-center text-[11px] mb-8" style={{ color: "var(--text-muted)" }}>
                  {savingsMsg}
                </p>
              )}

              {/* Top-Up Packs */}
              <div className="mb-4">
                <h3
                  className="text-[11px] font-semibold uppercase tracking-widest mb-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Credit Top-Ups
                </h3>
                <p className="text-[11px] mb-4" style={{ color: "var(--text-muted)" }}>
                  Instant credits. Cost more per credit than subscribing.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-6">
                {topups.map((pack) => (
                  <button
                    key={pack.index}
                    onClick={() => handleTopup(pack.index)}
                    disabled={purchasing === pack.index}
                    className="p-4 border text-center transition-colors"
                    style={{
                      background: "var(--bg-secondary)",
                      borderColor: "var(--border)",
                      borderRadius: "var(--radius)",
                      opacity: purchasing === pack.index ? 0.6 : 1,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = "var(--border-accent)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = "var(--border)";
                    }}
                  >
                    <p className="text-xl font-bold" style={{ color: "var(--text-primary)" }}>{pack.credits}</p>
                    <p className="text-[10px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {pack.label || "credits"}
                    </p>
                    <p className="text-[15px] font-semibold mt-2" style={{ color: "var(--text-primary)" }}>${pack.price}</p>
                    <p className="text-[10px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {pack.per_credit}/credit
                    </p>
                  </button>
                ))}
              </div>

              {topups.length > 0 && topups[0].warning && (
                <div
                  className="px-3 py-2.5 text-[11px] mb-6"
                  style={{
                    background: "var(--warning-subtle)",
                    borderLeft: "2px solid var(--warning)",
                    color: "var(--text-secondary)",
                    borderRadius: "var(--radius)",
                  }}
                >
                  {topups[0].warning}
                </div>
              )}

              {/* Current Balance */}
              <div className="text-center text-[11px]" style={{ color: "var(--text-muted)" }}>
                Current balance:{" "}
                {billing?.is_unlimited ? "Unlimited" : `${billing?.credits_remaining ?? 0} credits`} ·{" "}
                {billing?.tier_name || "Free"} plan
              </div>

              {/* Manage Subscription */}
              {billing && billing.tier !== "free" && (
                <div className="text-center mt-4">
                  <button
                    onClick={handleManageSubscription}
                    className="text-[12px] underline"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Manage subscription
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
