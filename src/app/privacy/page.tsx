import Link from "next/link";
import { Shield, ArrowLeft, Database, Lock, EyeOff, UserCheck } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | Retenir",
  description: "Privacy policy for Retenir.",
};

export default function PrivacyPolicy() {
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
            <span className="text-[11px] font-semibold tracking-wider uppercase">Privacy</span>
          </div>
          <h1 className="text-4xl font-bold mb-4 tracking-tight">Privacy Policy</h1>
          <p className="text-[15px]" style={{ color: "var(--text-secondary)" }}>
            Last Updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>

        <div className="space-y-12 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {/* Section 1 */}
          <section className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <Database size={18} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
              </div>
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>What Data We Collect</h2>
            </div>
            <p>We only collect the essential information needed to provide you with Retenir&apos;s services. This includes:</p>
            <ul className="list-disc pl-5 space-y-2 mt-2">
              <li><strong>Email address</strong> (required for signup and login)</li>
              <li><strong>Name</strong> (optional, for your profile)</li>
              <li><strong>Notes content</strong> (the text, PDFs, or audio you upload to generate study materials)</li>
              <li><strong>Study sessions & quiz data</strong> (adaptive learning progress to power spaced repetition)</li>
              <li><strong>Usage data</strong> (to track AI credit usage)</li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <UserCheck size={18} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
              </div>
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>How We Use It & Who We Share It With</h2>
            </div>
            <p>
              Your data is used strictly to provide and improve the Retenir experience, such as generating tailored study notes, tracking your spaced repetition intervals, and managing your account and billing.
            </p>
            <p className="mt-2">
              <strong>We do not share your data with third parties</strong>, except for essential service providers (e.g., Supabase for database hosting, Vercel for web hosting). We do not sell your data, ever.
            </p>
          </section>

          {/* Section 3 */}
          <section className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <EyeOff size={18} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
              </div>
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>What We DO NOT Collect</h2>
            </div>
            <p>We believe in absolute minimalism when it comes to user data. Therefore:</p>
            <ul className="list-disc pl-5 space-y-2 mt-2">
              <li><strong>No payment data:</strong> We do not store or process your credit card information. All payments are securely handled by Stripe.</li>
              <li><strong>No advertising data:</strong> We do not track you to serve ads.</li>
              <li><strong>No third-party tracking:</strong> We do not use third-party analytics cookies or trackers to monitor your behavior across the web.</li>
              <li><strong>No selling data:</strong> Your study materials are yours. We do not sell your personal information or content to any broker or company.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <Lock size={18} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
              </div>
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>Data Retention & Protection (PIPEDA)</h2>
            </div>
            <p>
              Under PIPEDA guidelines, we ensure your data is kept secure and retained only as long as necessary:
            </p>
            <ul className="list-disc pl-5 space-y-2 mt-2">
              <li><strong>How long we store data:</strong> We retain your personal data and study content as long as your account is active. If you delete your account, your data (including notes, quizzes, and profile) is permanently deleted within 30 days.</li>
              <li><strong>How we protect it:</strong> Your data is protected using industry-standard security measures, including encryption in transit (HTTPS/TLS) and encryption at rest provided by our database infrastructure (Supabase/PostgreSQL). We implement row-level security so that only you can access your private data.</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
                <Shield size={18} strokeWidth={1.5} style={{ color: "var(--text-primary)" }} />
              </div>
              <h2 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>How Users Can Delete Their Data</h2>
            </div>
            <p>
              You have the right to access, modify, or delete your personal data at any time. You can delete your account directly from your account settings menu within the Retenir dashboard. Alternatively, you can request account deletion by contacting us at the email below, and we will process the deletion promptly.
            </p>
          </section>

          <section className="pt-8 border-t" style={{ borderColor: "var(--border)" }}>
            <p className="text-[13px]" style={{ color: "var(--text-muted)" }}>
              <strong>Contact Information:</strong> If you have any questions or concerns about this Privacy Policy, your data, or if you wish to exercise your privacy rights, please contact our privacy team at <a href="mailto:hi@retenir.app" style={{ color: "var(--accent)", textDecoration: "none" }}>hi@retenir.app</a>.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
