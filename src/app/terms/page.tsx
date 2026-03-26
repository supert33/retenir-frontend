import Link from "next/link";
import { Shield, FileText, ArrowLeft, Brain, Mic, CreditCard, Scale } from "lucide-react";

export const metadata = {
  title: "Terms of Service | Retenir",
  description: "Terms of service and user agreement for Retenir.",
};

export default function TermsOfService() {
  return (
    <div className="min-h-screen app-shell" style={{ background: "var(--bg-primary)", color: "var(--text-primary)" }}>
      {/* Header */}
      <header className="sticky top-0 z-50 px-6 h-16 border-b flex items-center justify-between backdrop-blur-md" style={{ borderColor: "var(--border)", background: "rgba(10, 10, 10, 0.8)" }}>
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <ArrowLeft size={16} strokeWidth={1.5} style={{ color: "var(--text-muted)" }} />
            <span className="text-[13px] font-bold tracking-[0.15em] uppercase" style={{ color: "var(--accent)" }}>Retenir</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-6 py-16 sm:py-24">
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6" style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}>
            <Shield size={14} strokeWidth={1.5} />
            <span className="text-[11px] font-semibold tracking-wider uppercase">Legal</span>
          </div>
          <h1 className="text-4xl font-bold mb-4 tracking-tight">Terms of Service</h1>
          <p className="text-[15px]" style={{ color: "var(--text-secondary)" }}>
            Last Updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>

        <div className="space-y-12 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {/* Section 1 */}
          <section className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <FileText size={18} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
              </div>
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>1. Agreement to Terms</h2>
            </div>
            <p>
              By accessing or using Retenir, you agree to be bound by these Terms of Service. If you disagree with any part of these terms, you may not access the service. 
              You must be at least 13 years of age to use Retenir. If you are under 18, you represent that you have your parent or guardian&apos;s permission to use the service.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <Brain size={18} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
              </div>
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>2. AI Features & Acceptable Use</h2>
            </div>
            <p>
              Retenir utilizes artificial intelligence to generate notes, summaries, quizzes, diagrams, and semantic graphs based on user-provided content.
            </p>
            <ul className="list-disc pl-5 space-y-2 mt-2">
              <li><strong>Accuracy:</strong> AI-generated content may occasionally be inaccurate, incomplete, or misleading. You are solely responsible for reviewing and verifying the accuracy of any generated study materials before relying on them for academic or professional purposes.</li>
              <li><strong>Prohibited Use:</strong> You agree NOT to use Retenir to cheat on live exams, plagiarize, generate harmful/illegal content, or violate the academic integrity policies of your educational institution.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <Mic size={18} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
              </div>
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>3. Lecture Capture & Audio Privacy</h2>
            </div>
            <p>
              When using the Lecture Capture feature to record and transcribe audio:
            </p>
            <ul className="list-disc pl-5 space-y-2 mt-2">
              <li><strong>Consent to Record:</strong> You are strictly responsible for ensuring you have the legal right and necessary consent from instructors, speakers, and participants to record their audio before initiating a capture session.</li>
              <li>Retenir is not liable for unauthorized audio recordings made by users. Audio data is processed to generate transcripts and notes, and is stored securely in accordance with our Privacy Policy.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <FileText size={18} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
              </div>
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>4. Content Ownership & Rights</h2>
            </div>
            <p>
              You retain all ownership rights to the raw content you upload to Retenir (including PDFs, documents, audio, and typed notes). 
              By uploading or processing content on Retenir, you grant us a worldwide, non-exclusive license to use, host, store, process, and transmit your content solely for the purpose of providing, maintaining, and improving the service to you.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <CreditCard size={18} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
              </div>
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>5. Subscriptions & Billing</h2>
            </div>
            <p>
              Retenir offers free, Core, Student, and Unlimited subscription tiers, as well as one-time AI credit top-ups.
            </p>
            <ul className="list-disc pl-5 space-y-2 mt-2">
              <li><strong>Renewals:</strong> Subscriptions automatically renew at the end of each billing cycle unless cancelled prior to the renewal date.</li>
              <li><strong>Credits:</strong> Unused AI credits granted via monthly subscriptions typically expire at the end of the billing cycle. Purchased top-up credits do not expire as long as your account remains active.</li>
              <li><strong>Refunds:</strong> All payments are non-refundable except where required by applicable law. You may cancel your subscription at any time to prevent future charges.</li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <Scale size={18} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
              </div>
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>6. Limitation of Liability</h2>
            </div>
            <p>
              Retenir is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis. We disclaim all warranties, express or implied, regarding the service&apos;s reliability, accuracy, or suitability for any specific academic or professional outcome.
              To the maximum extent permitted by law, Retenir shall not be liable for any indirect, incidental, or consequential damages resulting from your use of the service.
            </p>
          </section>

          <section className="pt-8 border-t" style={{ borderColor: "var(--border)" }}>
            <p className="text-[13px] text-center" style={{ color: "var(--text-muted)" }}>
              If you have any questions about these Terms, please contact us at legal@retenir.app.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
