import Link from "next/link";
import { Shield, FileText, ArrowLeft, Brain, Mic, CreditCard, Scale } from "lucide-react";

export const metadata = {
  title: "Terms of Service | Retenir",
  description: "Terms of service and user agreement for Retenir.",
};

function SectionIcon({ children }: { children: React.ReactNode }) {
  return (
    <div className="p-2 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]">
      {children}
    </div>
  );
}

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] font-ui">
      {/* Header */}
      <header className="sticky top-0 z-50 h-16 px-8 flex items-center border-b border-[var(--border)] backdrop-blur-md bg-[var(--bg-primary)]/90">
        <Link href="/" className="flex items-center gap-2 no-underline group">
          <ArrowLeft size={16} strokeWidth={2} className="text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors" />
          <span className="font-brand text-[13px] font-bold tracking-widest uppercase text-[var(--accent)]">Retenir</span>
        </Link>
      </header>

      <main className="max-w-[720px] mx-auto px-8 pt-16 pb-24">
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-6 bg-[var(--accent-subtle)] text-[var(--accent)]">
            <Shield size={14} strokeWidth={2} />
            <span className="text-[11px] font-bold tracking-[0.15em] uppercase">Legal</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-extrabold tracking-tight mb-4 text-[var(--text-primary)]">Terms of Service</h1>
          <p className="font-display text-base text-[var(--text-muted)]">
            Last Updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>

        <div className="flex flex-col gap-12 font-ui text-[14px] leading-loose text-[var(--text-secondary)]">
          <section>
            <div className="flex items-center gap-3 mb-4">
              <SectionIcon><FileText size={18} strokeWidth={2} /></SectionIcon>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">1. Agreement to Terms</h2>
            </div>
            <p>By accessing or using Retenir, you agree to be bound by these Terms of Service. If you disagree with any part of these terms, you may not access the service. You must be at least 13 years of age to use Retenir. If you are under 18, you represent that you have your parent or guardian&apos;s permission to use the service.</p>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <SectionIcon><Brain size={18} strokeWidth={2} /></SectionIcon>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">2. AI Features &amp; Acceptable Use</h2>
            </div>
            <p>Retenir utilizes artificial intelligence to generate notes, summaries, quizzes, diagrams, and semantic graphs based on user-provided content.</p>
            <ul className="list-disc pl-5 mt-2 flex flex-col gap-2">
              <li><strong>Accuracy:</strong> AI-generated content may occasionally be inaccurate, incomplete, or misleading. You are solely responsible for reviewing and verifying the accuracy of any generated study materials before relying on them for academic or professional purposes.</li>
              <li><strong>Prohibited Use:</strong> You agree NOT to use Retenir to cheat on live exams, plagiarize, generate harmful/illegal content, or violate the academic integrity policies of your educational institution.</li>
            </ul>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <SectionIcon><Mic size={18} strokeWidth={2} /></SectionIcon>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">3. Lecture Capture &amp; Audio Privacy</h2>
            </div>
            <p>When using the Lecture Capture feature to record and transcribe audio:</p>
            <ul className="list-disc pl-5 mt-2 flex flex-col gap-2">
              <li><strong>Consent to Record:</strong> You are strictly responsible for ensuring you have the legal right and necessary consent from instructors, speakers, and participants to record their audio before initiating a capture session.</li>
              <li>Retenir is not liable for unauthorized audio recordings made by users. Audio data is processed to generate transcripts and notes, and is stored securely in accordance with our Privacy Policy.</li>
            </ul>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <SectionIcon><FileText size={18} strokeWidth={2} /></SectionIcon>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">4. Content Ownership &amp; Rights</h2>
            </div>
            <p>You retain all ownership rights to the raw content you upload to Retenir (including PDFs, documents, audio, and typed notes). By uploading or processing content on Retenir, you grant us a worldwide, non-exclusive license to use, host, store, process, and transmit your content solely for the purpose of providing, maintaining, and improving the service to you.</p>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <SectionIcon><CreditCard size={18} strokeWidth={2} /></SectionIcon>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">5. Subscriptions &amp; Billing</h2>
            </div>
            <p>Retenir offers free, Core, Student, and Unlimited subscription tiers, as well as one-time AI credit top-ups.</p>
            <ul className="list-disc pl-5 mt-2 flex flex-col gap-2">
              <li><strong>Renewals:</strong> Subscriptions automatically renew at the end of each billing cycle unless cancelled prior to the renewal date.</li>
              <li><strong>Credits:</strong> Unused AI credits granted via monthly subscriptions typically expire at the end of the billing cycle. Purchased top-up credits do not expire as long as your account remains active.</li>
              <li><strong>Refunds:</strong> All payments are non-refundable except where required by applicable law. You may cancel your subscription at any time to prevent future charges.</li>
            </ul>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <SectionIcon><Scale size={18} strokeWidth={2} /></SectionIcon>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">6. Limitation of Liability</h2>
            </div>
            <p>Retenir is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis. We disclaim all warranties, express or implied, regarding the service&apos;s reliability, accuracy, or suitability for any specific academic or professional outcome. To the maximum extent permitted by law, Retenir shall not be liable for any indirect, incidental, or consequential damages resulting from your use of the service.</p>
          </section>

          <section className="pt-8 border-t border-[var(--border)]">
            <p className="text-[13px] text-center text-[var(--text-muted)]">
              If you have any questions about these Terms, please contact us at <a href="mailto:legal@retenir.app" className="text-[var(--accent)] hover:underline">legal@retenir.app</a>.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
