import Link from "next/link";
import { ArrowLeft, Cookie } from "lucide-react";

export const metadata = {
  title: "Cookie Policy | Retenir",
  description: "Cookie policy for Retenir.",
};

export default function CookiesPage() {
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
            <Cookie size={14} strokeWidth={2} />
            <span className="text-[11px] font-bold tracking-[0.15em] uppercase">Cookies</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-extrabold tracking-tight mb-4 text-[var(--text-primary)]">Cookie Policy</h1>
          <p className="font-display text-base text-[var(--text-muted)]">
            Last updated: March 2026
          </p>
        </div>

        <div className="flex flex-col gap-10 font-ui text-[14px] leading-loose text-[var(--text-secondary)]">
          <section>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-3">What are cookies?</h2>
            <p>Cookies are small text files stored on your device when you visit a website.</p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-3">What cookies does Retenir use?</h2>
            <p className="mb-6">
              Retenir only uses essential cookies required for authentication and security.
              We do not use any tracking, advertising, or third-party cookies.
            </p>

            <div className="surface-card overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-tertiary)]">
                    <th className="py-3 px-4 text-[13px] font-semibold text-[var(--text-primary)]">Cookie</th>
                    <th className="py-3 px-4 text-[13px] font-semibold text-[var(--text-primary)]">Purpose</th>
                    <th className="py-3 px-4 text-[13px] font-semibold text-[var(--text-primary)]">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { name: "sb-access-token", purpose: "Keeps you logged in", duration: "Session" },
                    { name: "sb-refresh-token", purpose: "Refreshes your session automatically", duration: "30 days" },
                  ].map((row, i, arr) => (
                    <tr key={row.name} className={i !== arr.length - 1 ? "border-b border-[var(--border)]" : ""}>
                      <td className="py-3 px-4 text-[13px] font-mono text-[var(--accent)]">{row.name}</td>
                      <td className="py-3 px-4 text-[13px]">{row.purpose}</td>
                      <td className="py-3 px-4 text-[13px]">{row.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-3">Do I need to consent?</h2>
            <p>Because we only use essential cookies, no consent banner is required. These cookies are necessary for Retenir to function and cannot be disabled without breaking the application.</p>
          </section>

          <section className="pt-8 border-t border-[var(--border)]">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-3">Contact</h2>
            <p>Questions? Email us at <a href="mailto:hi@retenir.app" className="text-[var(--accent)] hover:underline">hi@retenir.app</a></p>
          </section>
        </div>
      </main>
    </div>
  );
}
