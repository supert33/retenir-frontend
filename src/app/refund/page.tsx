import Link from "next/link";
import { ArrowLeft, RefreshCcw, FileText } from "lucide-react";

export const metadata = {
  title: "Refund Policy | Retenir",
  description: "Refund policy for Retenir.",
};

function SectionIcon({ children }: { children: React.ReactNode }) {
  return (
    <div className="p-2 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]">
      {children}
    </div>
  );
}

export default function RefundPolicy() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] font-ui">
      {/* Header */}
      <header className="sticky top-0 z-50 h-16 px-8 flex items-center border-b border-[var(--border)] backdrop-blur-md bg-[var(--bg-primary)]/90">
        <Link href="/" className="flex items-center gap-2 no-underline group">
          <ArrowLeft size={16} strokeWidth={2} className="text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors" />
          <span className="font-brand text-[13px] font-bold tracking-widest uppercase text-[var(--accent)]">Retenir</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="max-w-[720px] mx-auto px-8 pt-16 pb-24">
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-6 bg-[var(--accent-subtle)] text-[var(--accent)]">
            <RefreshCcw size={14} strokeWidth={2} />
            <span className="text-[11px] font-bold tracking-[0.15em] uppercase">Policy</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-extrabold tracking-tight mb-4 text-[var(--text-primary)]">Refund Policy</h1>
          <p className="font-display text-base text-[var(--text-muted)]">
            Last Updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>

        <div className="flex flex-col gap-12 font-ui text-[14px] leading-loose text-[var(--text-secondary)]">
          <section>
            <div className="flex items-center gap-3 mb-4">
              <SectionIcon>
                <FileText size={18} strokeWidth={2} />
              </SectionIcon>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">General Policy</h2>
            </div>
            <p>Retenir offers a free tier so you can experience the core features before committing to a paid plan. Because of the significant compute costs associated with generating AI study materials, <strong>all subscription payments and credit top-up purchases are strictly non-refundable</strong>, except where explicitly required by applicable law.</p>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <SectionIcon>
                <RefreshCcw size={18} strokeWidth={2} />
              </SectionIcon>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Subscription Cancellations</h2>
            </div>
            <p>You may cancel your subscription at any time. When you cancel:</p>
            <ul className="list-disc pl-5 mt-2 flex flex-col gap-2">
              <li>Your cancellation will take effect at the end of the current paid billing cycle.</li>
              <li>You will not be charged again.</li>
              <li>You will retain access to your paid tier features and credits until the billing cycle ends.</li>
              <li>No prorated refunds will be issued for unused time or credits in the final billing cycle.</li>
            </ul>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <SectionIcon>
                <FileText size={18} strokeWidth={2} />
              </SectionIcon>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Exceptional Circumstances</h2>
            </div>
            <p>We recognize that unexpected issues can arise. If you believe you were charged in error due to a technical glitch on our end, or if your account was demonstrably compromised, please contact us within 7 days of the charge. We will review such cases individually, though we reserve the right to decline a refund if usage (such as AI generation) occurred during that period.</p>
          </section>

          <section className="pt-8 border-t border-[var(--border)]">
            <p className="text-[13px] text-center text-[var(--text-muted)]">
              <strong>Questions?</strong> Please contact our billing support team at <a href="mailto:billing@retenir.app" className="text-[var(--accent)] hover:underline">billing@retenir.app</a>.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
