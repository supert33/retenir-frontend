import Link from "next/link";
import { ArrowLeft, Check, Star, Zap, Crown, CreditCard } from "lucide-react";

export const metadata = {
  title: "Pricing | Retenir",
  description: "Simple, transparent pricing for Retenir.",
};

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "0",
    interval: "forever",
    description: "Perfect for getting started with AI studying.",
    icon: Star,
    color: "var(--text-muted)",
    features: ["50 AI Credits / month", "Basic Note Generation", "Standard Quiz Modes", "Community Support"],
    buttonText: "Get Started",
    buttonVariant: "btn-secondary",
  },
  {
    id: "core",
    name: "Core",
    price: "8",
    interval: "per month",
    description: "Everything you need for serious academic progress.",
    icon: Zap,
    color: "var(--accent)",
    recommended: true,
    features: ["500 AI Credits / month", "Advanced Essay Tools", "Unlimited Lecture Captures", "Priority Support"],
    buttonText: "Start Free Trial",
    buttonVariant: "btn-primary",
  },
  {
    id: "unlimited",
    name: "Unlimited",
    price: "24",
    interval: "per month",
    description: "No limits. Full access to all premium features.",
    icon: Crown,
    color: "var(--warning)",
    features: ["Unlimited AI Credits", "Early Access to New Features", "1-on-1 Onboarding", "24/7 Dedicated Support"],
    buttonText: "Go Unlimited",
    buttonVariant: "btn-secondary",
  }
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] font-ui">
      {/* Header */}
      <header className="sticky top-0 z-50 h-16 px-8 flex items-center justify-between border-b border-[var(--border)] backdrop-blur-md bg-[var(--bg-primary)]/90">
        <Link href="/" className="flex items-center gap-2 no-underline group">
          <ArrowLeft size={16} strokeWidth={2} className="text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors" />
          <span className="font-brand text-[13px] font-bold tracking-widest uppercase text-[var(--accent)]">Retenir</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-[13px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
            Log in
          </Link>
          <Link href="/login" className="btn-primary py-2 px-4 text-[13px]">
            Sign up free
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1128px] mx-auto px-8 pt-24 pb-32">
        <div className="text-center mb-16 max-w-[640px] mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-6 bg-[var(--accent-subtle)] text-[var(--accent)]">
            <CreditCard size={14} strokeWidth={2} />
            <span className="text-[11px] font-bold tracking-[0.15em] uppercase">Pricing</span>
          </div>
          <h1 className="font-display text-5xl md:text-6xl font-extrabold tracking-tight mb-6 text-[var(--text-primary)]">
            Invest in your mind.
          </h1>
          <p className="font-ui text-lg text-[var(--text-secondary)] leading-relaxed">
            Simple, transparent pricing. Choose the plan that best fits your study needs and start learning smarter today.
          </p>
        </div>

        {/* Pricing Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className="relative p-8 surface-elevated rounded-2xl flex flex-col group transition-all"
              style={{
                borderColor: plan.recommended ? "var(--accent)" : "var(--border)",
                boxShadow: plan.recommended ? "0 0 0 1px var(--accent), var(--shadow-sm)" : "var(--shadow-sm)",
              }}
            >
              {plan.recommended && (
                <span className="absolute -top-3.5 left-6 px-3 py-1 text-[11px] font-bold uppercase tracking-widest bg-[var(--accent)] text-white rounded-full">
                  Most Popular
                </span>
              )}

              <div className="flex items-center gap-2 mb-4 mt-2">
                <plan.icon size={20} strokeWidth={2} style={{ color: plan.color }} />
                <span className="font-bold text-2xl tracking-tight text-[var(--text-primary)]">
                  {plan.name}
                </span>
              </div>

              <div className="text-4xl font-bold mb-2 tracking-tight text-[var(--text-primary)]">
                {plan.price === "0" ? "Free" : <>${plan.price}</>}
                {plan.price !== "0" && (
                  <span className="text-[16px] font-medium ml-1 text-[var(--text-muted)]">
                    /mo
                  </span>
                )}
              </div>

              <p className="text-[14px] mb-8 text-[var(--text-muted)] min-h-[40px]">
                {plan.description}
              </p>

              <ul className="flex-1 space-y-4 mb-8">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-3 text-[14px] font-medium text-[var(--text-secondary)]">
                    <Check size={16} className="mt-0.5 flex-shrink-0 text-[var(--accent)]" strokeWidth={2.5} />
                    {f}
                  </li>
                ))}
              </ul>

              <Link
                href="/login"
                className={`w-full py-3 text-[14px] text-center ${plan.buttonVariant}`}
              >
                {plan.buttonText}
              </Link>
            </div>
          ))}
        </div>

        {/* FAQ or Extra info */}
        <div className="max-w-[720px] mx-auto text-center border-t border-[var(--border)] pt-12">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] mb-4">Have questions?</h2>
          <p className="text-[14px] text-[var(--text-secondary)] mb-6">
            We&apos;re here to help you find the right plan for your academic journey.
          </p>
          <a href="mailto:hi@retenir.app" className="text-[14px] font-bold text-[var(--accent)] hover:underline">
            Contact Support &rarr;
          </a>
        </div>
      </main>
    </div>
  );
}
