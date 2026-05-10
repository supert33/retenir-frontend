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
      <div className="flex items-center justify-between px-6 h-12 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2">
          {!sidebarOpen && (
            <button onClick={toggleSidebar} className="p-1.5 rounded-md hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] transition-colors">
              <PanelLeft size={16} strokeWidth={2} />
            </button>
          )}
          <CreditCard size={16} strokeWidth={2} className="text-[var(--accent)]" />
          <span className="text-[14px] font-bold tracking-tight text-[var(--text-primary)]">
            Plans & Credits
          </span>
        </div>
        {!agentPanelOpen && (
          <button onClick={toggleAgentPanel} className="p-1.5 rounded-md hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] transition-colors">
            <PanelRight size={16} strokeWidth={2} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="w-full max-w-[1128px] mx-auto px-8 md:px-12 py-10">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 size={20} className="animate-spin" style={{ color: "var(--accent)" }} />
            </div>
          ) : (
            <>
              {/* Coming Soon Banner */}
              {comingSoon && (
                <div
                  className="mb-6 px-4 py-3 text-base flex items-center justify-between"
                  style={{ background: "var(--accent-subtle)", border: "1px solid var(--accent)", borderRadius: "var(--radius)", color: "var(--accent)" }}
                >
                  <span>⚡ Subscriptions &amp; top-ups are <strong>coming soon</strong>. Payment is not available yet.</span>
                  <button onClick={() => setComingSoon(false)} style={{ color: "var(--accent)", background: "transparent", border: "none", cursor: "pointer", fontSize: "14px" }}>✕</button>
                </div>
              )}

              {/* Header */}
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] mb-3">
          Choose Your Plan
        </h2>
        <p className="text-[15px] text-[var(--text-secondary)]">
          Unlock the full power of AI-assisted studying
        </p>
        <p className="text-[13px] font-medium mt-3 text-[var(--warning)]">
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
                      className="relative p-8 surface-elevated rounded-2xl flex flex-col group transition-all"
                      style={{
                        borderColor: isRec ? "var(--accent)" : "var(--border)",
                        boxShadow: isRec ? "0 0 0 1px var(--accent), var(--shadow-sm)" : "var(--shadow-sm)",
                      }}
                    >
                      {isRec && (
                        <span className="absolute -top-3.5 left-6 px-3 py-1 text-[11px] font-bold uppercase tracking-widest bg-[var(--accent)] text-white rounded-full">
                          Best Value
                        </span>
                      )}

                      <div className="flex items-center gap-2 mb-4 mt-2">
                        <Icon size={20} strokeWidth={2} style={{ color }} />
                        <span className="font-bold text-2xl tracking-tight text-[var(--text-primary)]">
                          {plan.name}
                        </span>
                      </div>

                      <div className="text-4xl font-bold mb-2 tracking-tight text-[var(--text-primary)]">
                        {plan.price_monthly === 0 ? (
                          "Free"
                        ) : (
                          <>
                            ${plan.price_monthly}
                            <span className="text-[16px] font-medium ml-1 text-[var(--text-muted)]">
                              /mo
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-[14px] mb-6 text-[var(--text-muted)]">
                        {plan.credits_monthly == null
                          ? "Unlimited credits"
                          : `${plan.credits_monthly} credits/month`}
                        {plan.per_credit_display && plan.per_credit_display !== "N/A" && (
                          <> · {plan.per_credit_display}</>
                        )}
                      </p>

                      <ul className="flex-1 space-y-3 mb-8">
                        {plan.features.map((f: string, i: number) => (
                          <li
                            key={i}
                            className="flex items-start gap-3 text-[14px] font-medium text-[var(--text-secondary)]"
                          >
                            <Check size={16} className="mt-0.5 flex-shrink-0 text-[var(--accent)]" strokeWidth={2.5} />
                            {f}
                          </li>
                        ))}
                      </ul>

                      <button
                        onClick={() => !isCurrent && handleSubscribe(plan.id)}
                        disabled={isCurrent || subscribing === plan.id}
                        className={`w-full py-3 text-[14px] ${isCurrent ? 'btn-ghost' : isRec ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        {subscribing === plan.id
                          ? "Processing..."
                          : isCurrent
                          ? "Current Plan"
                          : isRec
                          ? "Upgrade Now"
                          : plan.price_monthly > 0
                          ? "Select Plan"
                          : "Downgrade"}
                      </button>
                    </div>
                  );
                })}
              </div>

              {savingsMsg && (
                <p className="text-center text-base mb-8" style={{ color: "var(--text-muted)" }}>
                  {savingsMsg}
                </p>
              )}

              {/* Top-Up Packs */}
              <div className="mb-4">
                <h3
                  className="text-base font-semibold uppercase tracking-widest mb-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Credit Top-Ups
                </h3>
                <p className="text-base mb-4" style={{ color: "var(--text-muted)" }}>
                  Instant credits. Cost more per credit than subscribing.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-8">
                {topups.map((pack) => (
                  <button
                    key={pack.index}
                    onClick={() => handleTopup(pack.index)}
                    disabled={purchasing === pack.index}
                    className="surface-card p-6 text-center hover:border-[var(--border-accent)] transition-all flex flex-col items-center justify-center"
                    style={{
                      opacity: purchasing === pack.index ? 0.6 : 1,
                    }}
                  >
                    <p className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">{pack.credits}</p>
                    <p className="text-[12px] font-bold uppercase tracking-widest mt-1 text-[var(--text-muted)]">
                      {pack.label || "credits"}
                    </p>
                    <div className="w-12 h-px bg-[var(--border)] my-4" />
                    <p className="text-xl font-bold text-[var(--text-primary)]">${pack.price}</p>
                    <p className="text-[11px] font-medium mt-1 text-[var(--text-muted)]">
                      {pack.per_credit}/credit
                    </p>
                  </button>
                ))}
              </div>

              {topups.length > 0 && topups[0].warning && (
                <div
                  className="px-4 py-3 text-base mb-6 leading-relaxed"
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
              <div className="text-center text-base" style={{ color: "var(--text-muted)" }}>
                Current balance:{" "}
                {billing?.is_unlimited ? "Unlimited" : `${billing?.credits_remaining ?? 0} credits`} ·{" "}
                {billing?.tier_name || "Free"} plan
              </div>

              {/* Manage Subscription */}
              {billing && billing.tier !== "free" && (
                <div className="text-center mt-4">
                  <button
                    onClick={handleManageSubscription}
                    className="text-base underline"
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
