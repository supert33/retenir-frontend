'use client';
import Link from 'next/link';
import React, { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Preloader } from '@/components/ui/preloader';
import { FloatingMath } from '@/components/ui/floating-math';
import { HumanText } from '@/components/ui/human-text';
import { FeatureShowcase } from '@/components/ui/feature-showcase';
import { PricingCards } from '@/components/ui/pricing-cards';
import './landing.css';

export default function LandingPage() {
  const router = useRouter();

  // ━━━ CRITICAL SCROLL FIX ━━━
  useEffect(() => {
    const prev = document.body.style.overflow;
    const prevH = document.body.style.height;
    const prevHtml = document.documentElement.style.overflow;
    const prevHtmlH = document.documentElement.style.height;

    document.body.style.overflow = 'visible';
    document.body.style.height = 'auto';
    document.documentElement.style.overflow = 'visible';
    document.documentElement.style.height = 'auto';

    return () => {
      document.body.style.overflow = prev;
      document.body.style.height = prevH;
      document.documentElement.style.overflow = prevHtml;
      document.documentElement.style.height = prevHtmlH;
    };
  }, []);

  // ━━━ RESPONSIVE BREAKPOINTS ━━━
  const [width, setWidth] = useState(1200);
  useEffect(() => {
    setWidth(window.innerWidth);
    const fn = () => setWidth(window.innerWidth);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  const isMobile = width < 600;

  // ━━━ WAITLIST STATE ━━━
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [waitlistStatus, setWaitlistStatus] = useState<
    'idle' | 'loading' | 'success' | 'existing' | 'full' | 'higher_tier' | 'fake_email' | 'error'
  >('idle');

  const handleWaitlistSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      setWaitlistStatus('error');
      return;
    }
    setWaitlistStatus('loading');
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
      const secret = process.env.NEXT_PUBLIC_WAITLIST_SECRET || '';
      const res = await fetch(`${API_BASE}/api/v1/waitlist`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(secret ? { 'x-waitlist-key': secret } : {}),
        },
        body: JSON.stringify({ email, name: name || undefined }),
      });
      let detail = '';
      try {
        const json = await res.clone().json();
        detail = (json?.detail || json?.message || '').toString().toLowerCase();
      } catch {
        /* ignore */
      }
      if (res.status === 409) {
        if (detail.includes('higher') || detail.includes('tier') || detail.includes('premium')) {
          setWaitlistStatus('higher_tier');
        } else {
          setWaitlistStatus('existing');
        }
        return;
      }
      if (res.status === 410 || res.status === 507 || detail.includes('full') || detail.includes('closed')) {
        setWaitlistStatus('full');
        return;
      }
      if (res.status === 422 || res.status === 400) {
        if (detail.includes('disposable') || detail.includes('fake') || detail.includes('invalid')) {
          setWaitlistStatus('fake_email');
        } else {
          setWaitlistStatus('error');
        }
        return;
      }
      if (!res.ok) throw new Error('Failed to join');
      setWaitlistStatus('success');
      setEmail('');
      setName('');
    } catch {
      setWaitlistStatus('error');
    }
  };

  const currentYear = new Date().getFullYear();

  // Fade-in animation variants
  const fadeUp = {
    hidden: { opacity: 0, y: 24 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.1, duration: 0.7, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
    }),
  };

  return (
    <div style={{ position: 'relative' }}>
      <Preloader />

      <div className="landing-root">
        <FloatingMath />

        {/* ━━━ NAV ━━━ */}
        <nav className="landing-nav">
          <div className="landing-nav-brand">
            <span style={{ fontFamily: 'var(--font-brand)', fontWeight: 600 }}>Retenir</span>
          </div>
          <div className="landing-nav-actions">
            <button onClick={() => router.push('/signup')} className="landing-btn-ghost">
              Sign up
            </button>
            <button onClick={() => router.push('/login')} className="landing-btn-ghost">
              Sign in
            </button>
            <button
              onClick={() => document.getElementById('waitlist')?.scrollIntoView({ behavior: 'smooth' })}
              className="landing-btn-primary"
            >
              Get Core Free →
            </button>
          </div>
        </nav>

        {/* ━━━ HERO ━━━ */}
        <section className="landing-hero">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            style={{ position: 'relative', zIndex: 1 }}
          >
            <motion.h1 custom={0} variants={fadeUp}>
              Study smarter.
              <br />
              Remember <em>everything</em>.
            </motion.h1>

            <motion.p custom={1} variants={fadeUp} className="landing-hero-subtitle">
              <HumanText>
                The agentic study operating system. Raw knowledge extraction that strips away the noise so you can immediately grasp the structure of your notes.
              </HumanText>
            </motion.p>

            <motion.div
              custom={2}
              variants={fadeUp}
              style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center', flexWrap: 'wrap' }}
            >
              <button
                onClick={() => router.push('/signup')}
                className="landing-btn-primary"
                style={{ padding: 'var(--space-4) var(--space-8)', fontSize: 'var(--text-size-md)' }}
              >
                Start for free →
              </button>
              <button
                onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                className="landing-btn-ghost"
                style={{ padding: 'var(--space-4) var(--space-8)', fontSize: 'var(--text-size-md)' }}
              >
                See how it works
              </button>
            </motion.div>
          </motion.div>

          {/* Scroll indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2, duration: 1 }}
            style={{
              position: 'absolute',
              bottom: 'var(--space-10)',
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'var(--space-2)',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-ui)',
                fontSize: 'var(--text-size-xs)',
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: '#ccc',
              }}
            >
              Scroll
            </span>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                width: '1px',
                height: '24px',
                background: 'linear-gradient(to bottom, rgba(124,92,252,0.3), transparent)',
              }}
            />
          </motion.div>
        </section>

        {/* ━━━ HOW IT WORKS — BENTO GRID ━━━ */}
        <section
          id="how-it-works"
          style={{ padding: 'var(--space-24) var(--space-8)', position: 'relative' }}
        >
          <div className="landing-container">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-100px' }}
              style={{ textAlign: 'center', marginBottom: 'var(--space-16)' }}
            >
              <motion.div custom={0} variants={fadeUp} className="landing-section-label">
                HOW IT WORKS
              </motion.div>
              <motion.h2 custom={1} variants={fadeUp} className="landing-section-title">
                From lecture to mastery
                <br />
                <span className="muted">in three steps.</span>
              </motion.h2>
            </motion.div>

            <div className="landing-bento">
              {/* Step 1 — spans 2 cols */}
              <motion.div
                className="landing-bento-card span-2"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="step-number">1</div>
                <div className="step-label">01 / CAPTURE</div>
                <h3>Record or import</h3>
                <p>
                  <HumanText>
                    Drop into any lecture and hit record. Transcribes in real-time — or import PDFs, slides, and research papers. Every word timestamped and searchable.
                  </HumanText>
                </p>
                <div className="tech-tag">WebSocket · Real-time</div>
              </motion.div>

              {/* Step 2 */}
              <motion.div
                className="landing-bento-card"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="step-number">2</div>
                <div className="step-label">02 / PROCESS</div>
                <h3>AI structures everything</h3>
                <p>
                  <HumanText>
                    Content is chunked, embedded, and turned into Cornell notes, flashcards, and a live knowledge graph.
                  </HumanText>
                </p>
                <div className="tech-tag">RAG · pgvector</div>
              </motion.div>

              {/* Step 3 */}
              <motion.div
                className="landing-bento-card"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="step-number">3</div>
                <div className="step-label">03 / MASTER</div>
                <h3>Study with a plan</h3>
                <p>
                  <HumanText>
                    SM-2 spaced repetition surfaces weak spots. Knowledge graph shows how ideas connect across your whole course.
                  </HumanText>
                </p>
                <div className="tech-tag">SM-2 · Adaptive</div>
              </motion.div>

              {/* Bonus — visual hierarchy card */}
              <motion.div
                className="landing-bento-card span-2"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                style={{ background: 'linear-gradient(135deg, #F8F7FF 0%, #F0EDFF 100%)' }}
              >
                <div className="step-label">THE RESULT</div>
                <h3>Everything connected, nothing forgotten</h3>
                <p>
                  <HumanText>
                    Your notes become a living knowledge base. Every concept linked, every weakness tracked, every study session optimized. Built for students who are serious about learning.
                  </HumanText>
                </p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ━━━ FEATURES — INTERACTIVE SHOWCASE ━━━ */}
        <section style={{ padding: 'var(--space-24) var(--space-8)', position: 'relative' }}>
          <div className="landing-container">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-100px' }}
              style={{ marginBottom: 'var(--space-14)' }}
            >
              <motion.div custom={0} variants={fadeUp} className="landing-section-label">
                FEATURES
              </motion.div>
              <motion.h2 custom={1} variants={fadeUp} className="landing-section-title">
                Everything you need.
                <br />
                <span className="muted">Nothing you don&apos;t.</span>
              </motion.h2>
            </motion.div>

            <FeatureShowcase />
          </div>
        </section>

        {/* ━━━ PRICING ━━━ */}
        <section style={{ padding: 'var(--space-24) var(--space-8)', position: 'relative' }}>
          <div className="landing-container">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-100px' }}
              style={{ textAlign: 'center', marginBottom: 'var(--space-12)' }}
            >
              <motion.h2 custom={0} variants={fadeUp} className="landing-section-title">
                Our Plans
              </motion.h2>
            </motion.div>
            <PricingCards />
            <p className="landing-pricing-note">
              All plans include smart notes · lecture capture · quiz generation · No hidden fees
            </p>
          </div>
        </section>

        {/* ━━━ WAITLIST ━━━ */}
        <section id="waitlist" className="landing-waitlist">
          <div className="landing-waitlist-grid" />
          <div
            className="landing-container"
            style={{ maxWidth: '520px', position: 'relative', zIndex: 1 }}
          >
            <div className="badge">FIRST 10 ONLY</div>

            <h2
              className="landing-section-title"
              style={{ marginBottom: 'var(--space-4)' }}
            >
              First 10 get Core —{' '}
              <span style={{ color: '#22C55E' }}>1 month free.</span>
            </h2>

            <p
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-size-md)',
                color: '#888',
                lineHeight: 1.6,
                marginBottom: 'var(--space-12)',
              }}
            >
              <HumanText>
                Sign up now and get the Core plan (1500 credits/mo) free for your first month. No credit card. Ever. Only 10 spots.
              </HumanText>
            </p>

            <div style={{ maxWidth: '420px', margin: '0 auto', width: '100%' }}>
              {waitlistStatus === 'success' ? (
                <WaitlistResult
                  icon="✓"
                  iconColor="#22C55E"
                  title="Spot claimed!"
                  desc="If you're in the first 10, your Core plan is free for the first month — check your email!"
                />
              ) : waitlistStatus === 'existing' ? (
                <WaitlistResult
                  icon="✦"
                  iconColor="#7C5CFC"
                  title="Already registered"
                  desc="You're already in the list. Sign in to your account to check your tier and spot status."
                />
              ) : waitlistStatus === 'higher_tier' ? (
                <WaitlistResult
                  icon="★"
                  iconColor="#FFE066"
                  title="You're already on a better plan"
                  desc="Looks like your account already has a higher-tier subscription — this offer only applies to new Core users."
                />
              ) : waitlistStatus === 'full' ? (
                <div style={{ textAlign: 'center' }}>
                  <WaitlistResult
                    icon="✕"
                    iconColor="#EF4444"
                    title="All spots claimed"
                    desc="All 10 free spots have been claimed. Sign up normally and you'll still get all the Free plan features!"
                  />
                  <button
                    onClick={() => (window.location.href = '/signup')}
                    className="landing-btn-ghost"
                    style={{ marginTop: 'var(--space-4)' }}
                  >
                    Sign up for free anyway →
                  </button>
                </div>
              ) : waitlistStatus === 'fake_email' ? (
                <div style={{ textAlign: 'center' }}>
                  <WaitlistResult
                    icon="⚠"
                    iconColor="#F97316"
                    title="That email doesn't look real"
                    desc="Looks like a temporary or disposable address. Use your real email — we won't spam you, promise."
                  />
                  <button
                    onClick={() => {
                      setWaitlistStatus('idle');
                      setEmail('');
                    }}
                    className="landing-btn-primary"
                    style={{ marginTop: 'var(--space-4)', background: '#F97316' }}
                  >
                    Try a different email →
                  </button>
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} style={{ width: '100%' }}>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name (optional)"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (waitlistStatus !== 'idle' && waitlistStatus !== 'loading')
                        setWaitlistStatus('idle');
                    }}
                    placeholder="your@email.com"
                    className={waitlistStatus === 'error' ? 'error' : ''}
                  />
                  {waitlistStatus === 'error' && (
                    <div
                      style={{
                        color: '#EF4444',
                        fontSize: 'var(--text-size-sm)',
                        textAlign: 'left',
                        marginBottom: 'var(--space-3)',
                        marginTop: 'calc(-1 * var(--space-1))',
                      }}
                    >
                      Please provide a valid email.
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={waitlistStatus === 'loading'}
                    className="landing-btn-primary"
                    style={{
                      width: '100%',
                      padding: 'var(--space-4)',
                      fontSize: 'var(--text-size-md)',
                      opacity: waitlistStatus === 'loading' ? 0.6 : 1,
                      cursor: waitlistStatus === 'loading' ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 'var(--space-2)',
                    }}
                  >
                    {waitlistStatus === 'loading' ? (
                      <>
                        <div
                          style={{
                            width: '16px',
                            height: '16px',
                            border: '2px solid rgba(255,255,255,0.3)',
                            borderTopColor: 'white',
                            borderRadius: '50%',
                            animation: 'spin 0.7s linear infinite',
                          }}
                        />
                        Claiming...
                      </>
                    ) : (
                      'Claim Free Core Spot →'
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* ━━━ CTA ━━━ */}
        <section className="landing-cta">
          <div className="landing-cta-glow" />
          <div className="landing-container" style={{ position: 'relative', zIndex: 1 }}>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              Built for students who are <em>serious</em> about learning.
            </motion.h2>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2, duration: 0.6 }}
            >
              <button
                onClick={() => router.push('/signup')}
                className="landing-btn-primary"
                style={{ padding: 'var(--space-4) var(--space-8)', fontSize: 'var(--text-size-md)' }}
              >
                Start for free →
              </button>
            </motion.div>
          </div>
        </section>

        {/* ━━━ FOOTER ━━━ */}
        <footer className="landing-footer">
          <div className="landing-container">
            <div className="landing-footer-inner">
              <div className="landing-footer-brand">
                <span style={{ fontFamily: 'var(--font-brand)', fontWeight: 600 }}>Retenir</span>
              </div>
              <span className="landing-footer-tagline">
                Built by a student, for students 🇨🇦
              </span>
              <div className="landing-footer-links">
                {[
                  { label: 'Privacy', href: '/privacy' },
                  { label: 'Terms', href: '/terms' },
                  { label: 'Cookies', href: '/cookies' },
                  { label: 'Contact', href: 'mailto:support@retenir.app' },
                ].map((link) =>
                  link.href.startsWith('mailto:') ? (
                    <a key={link.label} href={link.href}>
                      {link.label}
                    </a>
                  ) : (
                    <Link key={link.label} href={link.href}>
                      {link.label}
                    </Link>
                  )
                )}
              </div>
            </div>
            <div className="landing-footer-bottom">
              <span>© {currentYear} Shubhang Nath Thakur. All rights reserved.</span>
              <a href="mailto:support@retenir.app">support@retenir.app</a>
            </div>
          </div>
        </footer>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
      `}</style>
    </div>
  );
}

/* ── Waitlist Result Helper ────────────────────── */
function WaitlistResult({
  icon,
  iconColor,
  title,
  desc,
}: {
  icon: string;
  iconColor: string;
  title: string;
  desc: string;
}) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div
        style={{
          width: '56px',
          height: '56px',
          margin: '0 auto var(--space-5)',
          border: `2px solid ${iconColor}`,
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: `0 4px 12px ${iconColor}33`,
        }}
      >
        <span style={{ fontSize: '24px', color: iconColor }}>{icon}</span>
      </div>
      <h3
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'var(--text-size-xl)',
          fontWeight: 700,
          marginBottom: 'var(--space-3)',
          color: '#1a1a1a',
        }}
      >
        {title}
      </h3>
      <p
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'var(--text-size-md)',
          color: '#888',
        }}
      >
        {desc}
      </p>
    </div>
  );
}