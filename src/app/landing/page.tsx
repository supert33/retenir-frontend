'use client';
import Link from 'next/link';

import React, { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Mic, FileText, Brain, Zap, CalendarDays, BookOpen } from 'lucide-react';
import { PricingCards } from '@/components/ui/pricing-cards';
import { Preloader } from '@/components/ui/preloader';
import { HeroSection } from '@/components/ui/hero-section';
import { LenisProvider } from '@/components/providers/lenis-provider';
import { ParticleBackground } from '@/components/ui/particle-background';
import { CursorFollower } from '@/components/ui/cursor-follower';
import { HeroStepsWrapper } from '@/components/ui/hero-steps-wrapper';
import { FullSiteStickyWrapper } from '@/components/ui/full-site-sticky-wrapper';

export default function LandingPage() {
  const router = useRouter();

  // ━━━ CRITICAL SCROLL FIX ━━━
  useEffect(() => {
    const prev = document.body.style.overflow;
    const prevH = document.body.style.height;
    const prevHtml = document.documentElement.style.overflow;
    const prevHtmlH = document.documentElement.style.height;
    const prevM = document.body.style.margin;
    const prevP = document.body.style.padding;
    const prevHtmlM = document.documentElement.style.margin;
    const prevHtmlP = document.documentElement.style.padding;

    document.body.style.overflow = 'visible';
    document.body.style.height = 'auto';
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.documentElement.style.overflow = 'visible';
    document.documentElement.style.height = 'auto';
    document.documentElement.style.margin = '0';
    document.documentElement.style.padding = '0';

    return () => {
      document.body.style.overflow = prev;
      document.body.style.height = prevH;
      document.body.style.margin = prevM;
      document.body.style.padding = prevP;
      document.documentElement.style.overflow = prevHtml;
      document.documentElement.style.height = prevHtmlH;
      document.documentElement.style.margin = prevHtmlM;
      document.documentElement.style.padding = prevHtmlP;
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
  const isTablet = width < 900;

  // ━━━ WAITLIST STATE ━━━
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [waitlistStatus, setWaitlistStatus] = useState<'idle' | 'loading' | 'success' | 'existing' | 'full' | 'higher_tier' | 'fake_email' | 'error'>('idle');

  const handleWaitlistSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      setWaitlistStatus('error');
      return;
    }

    setWaitlistStatus('loading');

    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
      const secret = process.env.NEXT_PUBLIC_WAITLIST_SECRET || '';
      const res = await fetch(`${API_BASE}/api/v1/waitlist`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(secret ? { 'x-waitlist-key': secret } : {}),
        },
        body: JSON.stringify({ email, name: name || undefined }),
      });

      // Try to parse JSON detail for nuanced error handling
      let detail = '';
      try {
        const json = await res.clone().json();
        detail = (json?.detail || json?.message || '').toString().toLowerCase();
      } catch { /* ignore parse errors */ }

      // 409 — duplicate registration
      if (res.status === 409) {
        // Check if the user already has a higher tier than what we're offering
        if (detail.includes('higher') || detail.includes('tier') || detail.includes('premium') || detail.includes('subscri') || detail.includes('paid')) {
          setWaitlistStatus('higher_tier');
        } else {
          setWaitlistStatus('existing');
        }
        return;
      }

      // 410 / 507 / custom — all spots taken
      if (res.status === 410 || res.status === 507 || detail.includes('full') || detail.includes('no spot') || detail.includes('limit') || detail.includes('closed')) {
        setWaitlistStatus('full');
        return;
      }

      // 422 / 400 — fake or disposable email
      if (res.status === 422 || res.status === 400) {
        if (detail.includes('disposable') || detail.includes('fake') || detail.includes('invalid') || detail.includes('temporary') || detail.includes('email')) {
          setWaitlistStatus('fake_email');
        } else {
          setWaitlistStatus('error');
        }
        return;
      }

      if (!res.ok) {
        throw new Error('Failed to join');
      }

      setWaitlistStatus('success');
      setEmail('');
      setName('');
    } catch (err) {
      setWaitlistStatus('error');
    }
  };

  const currentYear = new Date().getFullYear();

  return (
    <div style={{ position: 'relative' }}>
      <Preloader />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }
        
        .neo-root {
          background-color: #000;
          color: #fff;
          font-family: 'Space Grotesk', sans-serif;
          position: relative;
          z-index: 2;
          cursor: none;
        }
        .neo-root * { cursor: none; }

        .neo-max-width {
          max-width: 1200px;
          margin: 0 auto;
        }

        .neo-mono {
          font-family: 'Space Mono', monospace;
        }

        @keyframes marquee { 
          from { transform: translateX(0) } 
          to { transform: translateX(-50%) } 
        }
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes popIn { 
          from { transform: scale(0.8); opacity: 0 } 
          to { transform: scale(1); opacity: 1 } 
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) }
          50% { transform: translateY(-12px) }
        }
        
        @media (prefers-reduced-motion: reduce) {
          * { animation: none !important; transition: none !important; }
        }

        /* Nav Buttons */
        .nav-btn-outline {
          border: 2px solid rgba(255,255,255,0.15);
          background: transparent;
          color: rgba(255,255,255,0.5);
          padding: 7px 18px;
          border-radius: 0;
          font-family: 'Space Grotesk', sans-serif;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: border-color 0.15s;
        }
        .nav-btn-outline:hover {
          border-color: rgba(255,255,255,0.4);
        }

        .nav-btn-solid {
          border: 2px solid #7C5CFC;
          background: #7C5CFC;
          color: #fff;
          padding: 7px 18px;
          border-radius: 0;
          font-family: 'Space Grotesk', sans-serif;
          font-size: 13px;
          font-weight: 700;
          box-shadow: 3px 3px 0px rgba(124,92,252,0.4);
          cursor: pointer;
          transition: transform 0.1s, box-shadow 0.1s;
        }
        .nav-btn-solid:hover {
          transform: translate(-1px, -1px);
          box-shadow: 4px 4px 0px rgba(124,92,252,0.5);
        }

        /* Hero CTA Buttons */
        .hero-btn-primary {
          background: #7C5CFC;
          border: 2px solid #7C5CFC;
          color: #fff;
          padding: 14px 32px;
          font-family: 'Space Grotesk', sans-serif;
          font-size: 14px;
          font-weight: 700;
          border-radius: 0;
          box-shadow: 4px 4px 0px rgba(124,92,252,0.35);
          cursor: pointer;
          transition: transform 0.1s, box-shadow 0.1s;
          display: inline-block;
          text-align: center;
        }
        .hero-btn-primary:hover {
          transform: translate(-2px, -2px);
          box-shadow: 6px 6px 0px rgba(124,92,252,0.35);
        }
        .hero-btn-primary:active {
          transform: translate(1px, 1px);
          box-shadow: 2px 2px 0px rgba(124,92,252,0.35);
        }

        .hero-btn-secondary {
          background: transparent;
          border: 2px solid rgba(255,255,255,0.15);
          color: rgba(255,255,255,0.52);
          padding: 14px 32px;
          font-family: 'Space Grotesk', sans-serif;
          font-size: 14px;
          font-weight: 500;
          border-radius: 0;
          cursor: pointer;
          transition: border-color 0.15s;
          display: inline-block;
          text-align: center;
        }
        .hero-btn-secondary:hover {
          border-color: rgba(255,255,255,0.35);
        }
        
        .waitlist-input {
          width: 100%;
          padding: 13px 16px;
          background: rgba(255,255,255,0.04);
          border: 2px solid rgba(255,255,255,0.1);
          border-radius: 0;
          color: #fff;
          font-family: 'Space Grotesk', sans-serif;
          font-size: 14px;
          margin-bottom: 10px;
          box-sizing: border-box;
          transition: border-color 0.15s;
          outline: none;
        }
        .waitlist-input:focus {
          border-color: #7C5CFC;
        }
        .waitlist-input.error {
          border-color: #EF4444;
        }
        .ph-badge-wrapper {
          display: inline-block;
          padding: 6px;
          background: #000;
          border: 2px solid #7C5CFC;
          box-shadow: 4px 4px 0px rgba(124,92,252,0.35);
          transform: rotate(-1.5deg);
          transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          cursor: pointer;
          line-height: 0;
          text-decoration: none;
        }
        .ph-badge-wrapper:hover {
          transform: rotate(0deg) scale(1.03);
          box-shadow: 6px 6px 0px rgba(124,92,252,0.5);
          border-color: #fff;
        }
      `}</style>
      <LenisProvider>
        <div className="neo-root">
          <ParticleBackground />
          <CursorFollower />

          {/* ━━━ SECTION 1: NAV ━━━ */}
          <nav style={{
            position: 'sticky',
            top: 0,
            zIndex: 100,
            background: '#000',
            borderBottom: '2px solid rgba(255,255,255,0.1)',
            height: '56px',
            padding: '0 clamp(20px, 5vw, 60px)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: '18px',
              fontWeight: 800,
              color: '#7C5CFC',
              letterSpacing: '-0.02em',
              cursor: 'default'
            }}>
              RETENIR
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => router.push('/signup')} className="nav-btn-outline">
                Sign up
              </button>
              <button onClick={() => router.push('/login')} className="nav-btn-outline">
                Sign in
              </button>
              <button onClick={() => { document.getElementById('waitlist')?.scrollIntoView({ behavior: 'smooth' }) }} className="nav-btn-solid">
                Get Core Free →
              </button>
            </div>
          </nav>

          <FullSiteStickyWrapper panels={[
            <div key="hero" style={{ height: '100vh', width: '100vw', display: 'flex', alignItems: 'center' }}>
              <HeroSection />
            </div>,
            // Step 1
            <div key="step1" style={{ boxSizing: 'border-box', minHeight: '100vh', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px clamp(20px, 5vw, 60px)', position: 'relative' }}>
              <div className="neo-max-width" style={{ width: '100%' }}>
                <div style={{ marginBottom: '64px', textAlign: 'center' }}>
                  <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '10px', fontWeight: 700, color: '#7C5CFC', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '16px' }}>HOW IT WORKS</div>
                  <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 'clamp(32px, 5vw, 56px)', fontWeight: 800, letterSpacing: '-0.035em', marginBottom: '8px', lineHeight: 1.1 }}>From lecture to mastery<br /><span style={{ color: 'rgba(255,255,255,0.35)', fontWeight: 400 }}> in three steps.</span></h2>
                </div>
                <div style={{ maxWidth: '600px', margin: '0 auto', background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ background: '#000', padding: '64px 48px', position: 'relative', overflow: 'hidden' }}>
                    <div aria-hidden="true" style={{ position: 'absolute', top: '-20px', right: '12px', fontFamily: "'Space Mono', monospace", fontSize: '180px', fontWeight: 900, color: 'rgba(255,255,255,0.022)', userSelect: 'none', pointerEvents: 'none', lineHeight: 1 }}>1</div>
                    <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '11px', fontWeight: 700, color: '#7C5CFC', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '24px' }}>01 / CAPTURE</div>
                    <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '36px', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '18px' }}>Record or import</h3>
                    <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '16px', color: 'rgba(255,255,255,0.48)', lineHeight: 1.7, maxWidth: '400px' }}>Drop into any lecture and hit record. Transcribes in real-time — or import PDFs, slides, and papers.</p>
                    <div style={{ marginTop: '36px', fontFamily: "'Space Mono', monospace", fontSize: '11px', color: 'rgba(255,255,255,0.28)', border: '1px solid rgba(255,255,255,0.1)', padding: '4px 14px', display: 'inline-block' }}>WebSocket · Real-time</div>
                  </div>
                </div>
              </div>
            </div>,
            // Step 2
            <div key="step2" style={{ boxSizing: 'border-box', minHeight: '100vh', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px clamp(20px, 5vw, 60px)', position: 'relative' }}>
              <div className="neo-max-width" style={{ width: '100%' }}>
                <div style={{ maxWidth: '600px', margin: '0 auto', background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ background: '#000', padding: '64px 48px', position: 'relative', overflow: 'hidden' }}>
                    <div aria-hidden="true" style={{ position: 'absolute', top: '-20px', right: '12px', fontFamily: "'Space Mono', monospace", fontSize: '180px', fontWeight: 900, color: 'rgba(255,255,255,0.022)', userSelect: 'none', pointerEvents: 'none', lineHeight: 1 }}>2</div>
                    <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '11px', fontWeight: 700, color: '#7C5CFC', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '24px' }}>02 / PROCESS</div>
                    <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '36px', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '18px' }}>AI structures everything</h3>
                    <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '16px', color: 'rgba(255,255,255,0.48)', lineHeight: 1.7, maxWidth: '400px' }}>Content is chunked, embedded, and turned into Cornell notes, flashcards, and a live knowledge graph.</p>
                    <div style={{ marginTop: '36px', fontFamily: "'Space Mono', monospace", fontSize: '11px', color: 'rgba(255,255,255,0.28)', border: '1px solid rgba(255,255,255,0.1)', padding: '4px 14px', display: 'inline-block' }}>RAG · pgvector</div>
                  </div>
                </div>
              </div>
            </div>,
            // Step 3
            <div key="step3" style={{ boxSizing: 'border-box', minHeight: '100vh', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px clamp(20px, 5vw, 60px)', position: 'relative' }}>
              <div className="neo-max-width" style={{ width: '100%' }}>
                <div style={{ maxWidth: '600px', margin: '0 auto', background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ background: '#000', padding: '64px 48px', position: 'relative', overflow: 'hidden' }}>
                    <div aria-hidden="true" style={{ position: 'absolute', top: '-20px', right: '12px', fontFamily: "'Space Mono', monospace", fontSize: '180px', fontWeight: 900, color: 'rgba(255,255,255,0.022)', userSelect: 'none', pointerEvents: 'none', lineHeight: 1 }}>3</div>
                    <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '11px', fontWeight: 700, color: '#7C5CFC', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '24px' }}>03 / MASTER</div>
                    <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '36px', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '18px' }}>Study with a plan</h3>
                    <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '16px', color: 'rgba(255,255,255,0.48)', lineHeight: 1.7, maxWidth: '400px' }}>SM-2 spaced repetition surfaces weak spots. Knowledge graph shows how ideas connect across your whole course.</p>
                    <div style={{ marginTop: '36px', fontFamily: "'Space Mono', monospace", fontSize: '11px', color: 'rgba(255,255,255,0.28)', border: '1px solid rgba(255,255,255,0.1)', padding: '4px 14px', display: 'inline-block' }}>SM-2 · Adaptive</div>
                  </div>
                </div>
              </div>
            </div>,
            // Features
            <div key="features" style={{ width: '100vw', padding: '80px clamp(20px, 5vw, 60px)', position: 'relative' }}>
              <div className="neo-max-width">
                <div style={{ marginBottom: '56px' }}>
                  <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '10px', fontWeight: 700, color: '#7C5CFC', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '16px' }}>FEATURES</div>
                  <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 'clamp(32px, 5vw, 56px)', fontWeight: 800, letterSpacing: '-0.035em', marginBottom: '8px', lineHeight: 1.1 }}>Everything you need.<br /><span style={{ color: 'rgba(255,255,255,0.35)', fontWeight: 400 }}> Nothing you don&apos;t.</span></h2>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : isTablet ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)', gap: '1px', background: 'rgba(255,255,255,0.05)' }}>
                  {[
                    { icon: <Mic size={20} color="#7C5CFC" />, title: "Live Lecture Capture", desc: "Real-time transcription. Every word timestamped and searchable." },
                    { icon: <FileText size={20} color="#7C5CFC" />, title: "Smart Notes", desc: "Cornell-format summaries with key concepts. Not an outline — a study guide." },
                    { icon: <Brain size={20} color="#7C5CFC" />, title: "Knowledge Graph", desc: "Visualise connections across weeks. See the thread from lecture to exam." },
                    { icon: <Zap size={20} color="#7C5CFC" />, title: "Adaptive Quizzes", desc: "SM-2 spaced repetition. Fill-blank, matching, Bloom's taxonomy built in." },
                    { icon: <CalendarDays size={20} color="#7C5CFC" />, title: "Study Planner", desc: "Exam-aware scheduling weighted by weakest topics. Export to .ics." },
                    { icon: <BookOpen size={20} color="#7C5CFC" />, title: "RAG Chat", desc: "Ask anything. Answers from your notes with source citations shown." }
                  ].map((feat, i) => (
                    <div key={i} className="group" style={{ background: '#050505', padding: '36px 30px', transition: 'background 0.15s' }} onMouseEnter={(e) => e.currentTarget.style.background = '#0A0A0A'} onMouseLeave={(e) => e.currentTarget.style.background = '#050505'}>
                      <div style={{ width: '42px', height: '42px', border: '2px solid rgba(124,92,252,0.25)', background: 'rgba(124,92,252,0.07)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '18px', borderRadius: 0 }}>{feat.icon}</div>
                      <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '15px', fontWeight: 700, marginBottom: '9px', letterSpacing: '-0.01em' }}>{feat.title}</h3>
                      <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '13px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.68 }}>{feat.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>,
            // Pricing
            <div key="pricing" style={{ width: '100vw', display: 'flex', alignItems: 'center', padding: '80px clamp(20px, 5vw, 60px)', position: 'relative' }}>
              <div className="neo-max-width" style={{ width: '100%' }}>
                <div style={{ marginBottom: '48px', textAlign: 'center' }}>
                  <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 'clamp(32px, 5vw, 56px)', fontWeight: 800, letterSpacing: '-0.035em', marginBottom: '4px', lineHeight: 1.1 }}>Our Plans</h2>
                </div>
                <PricingCards />
                <div style={{ marginTop: '40px', textAlign: 'center', fontFamily: "'Space Mono', monospace", fontSize: '11px', color: 'rgba(255,255,255,0.2)' }}>All plans include smart notes · lecture capture · quiz generation · No hidden fees</div>
              </div>
            </div>,
            // Waitlist
            <div id="waitlist" key="waitlist" style={{ width: '100vw', padding: '100px clamp(20px, 5vw, 60px)', overflow: 'hidden', position: 'relative' }}>
              <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)', backgroundSize: '60px 60px', pointerEvents: 'none' }}></div>
              <div style={{ maxWidth: '520px', margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'inline-block', marginBottom: '24px', background: '#FFE500', color: '#000', fontFamily: "'Space Mono', monospace", fontSize: '10px', fontWeight: 700, padding: '4px 14px', border: '2px solid #000', boxShadow: '2px 2px 0px #000', transform: 'rotate(-1deg)' }}>FIRST 10 ONLY</div>
                <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 'clamp(30px, 5vw, 50px)', fontWeight: 800, letterSpacing: '-0.035em', marginBottom: '14px', lineHeight: 1.1 }}>First 10 get Core — <span style={{ color: '#22C55E' }}>1 month free.</span></h2>
                <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '15px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.6, marginBottom: '48px' }}>Sign up now and get the Core plan (1500 credits/mo) free for your first month. No credit card. Ever. Only 10 spots.</p>
                <div style={{ maxWidth: '420px', margin: '0 auto', width: '100%' }}>
                  {waitlistStatus === 'success' ? (
                    <div style={{ textAlign: 'center', animation: 'popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
                      <div style={{ width: '64px', height: '64px', margin: '0 auto 20px', border: '2px solid #22C55E', boxShadow: '3px 3px 0px #22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: '28px', color: '#22C55E' }}>✓</span></div>
                      <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '22px', fontWeight: 800, marginBottom: '10px' }}>Spot claimed! 🎉</h3>
                      <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '14px', color: 'rgba(255,255,255,0.48)' }}>If you&apos;re in the first 10, your Core plan is free for the first month — check your email!</p>
                    </div>
                  ) : waitlistStatus === 'existing' ? (
                    <div style={{ textAlign: 'center', animation: 'popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
                      <div style={{ width: '64px', height: '64px', margin: '0 auto 20px', border: '2px solid #7C5CFC', boxShadow: '3px 3px 0px #7C5CFC', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: '28px', color: '#7C5CFC' }}>✦</span></div>
                      <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '22px', fontWeight: 800, marginBottom: '10px' }}>Already registered ✨</h3>
                      <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '14px', color: 'rgba(255,255,255,0.48)' }}>You&apos;re already in the list. Sign in to your account to check your tier and spot status.</p>
                    </div>
                  ) : waitlistStatus === 'higher_tier' ? (
                    <div style={{ textAlign: 'center', animation: 'popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
                      <div style={{ width: '64px', height: '64px', margin: '0 auto 20px', border: '2px solid #FFE500', boxShadow: '3px 3px 0px #FFE500', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: '28px', color: '#FFE500' }}>★</span></div>
                      <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '22px', fontWeight: 800, marginBottom: '10px' }}>You&apos;re already on a better plan 😎</h3>
                      <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '14px', color: 'rgba(255,255,255,0.48)' }}>Looks like your account already has a higher-tier subscription — this offer only applies to new Core users.</p>
                    </div>
                  ) : waitlistStatus === 'full' ? (
                    <div style={{ textAlign: 'center', animation: 'popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
                      <div style={{ width: '64px', height: '64px', margin: '0 auto 20px', border: '2px solid #EF4444', boxShadow: '3px 3px 0px #EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: '28px', color: '#EF4444' }}>✕</span></div>
                      <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '22px', fontWeight: 800, marginBottom: '10px' }}>Ohh, you were too late 😔</h3>
                      <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '14px', color: 'rgba(255,255,255,0.48)' }}>All 10 free spots have been claimed. Sign up normally and you&apos;ll still get all the Free plan features!</p>
                      <button onClick={() => window.location.href = '/signup'} style={{ marginTop: '18px', padding: '11px 24px', background: 'transparent', color: 'rgba(255,255,255,0.6)', border: '2px solid rgba(255,255,255,0.15)', fontFamily: "'Space Grotesk', sans-serif", fontSize: '13px', fontWeight: 700, borderRadius: 0, cursor: 'pointer' }}>Sign up for free anyway →</button>
                    </div>
                  ) : waitlistStatus === 'fake_email' ? (
                    <div style={{ textAlign: 'center', animation: 'popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
                      <div style={{ width: '64px', height: '64px', margin: '0 auto 20px', border: '2px solid #F97316', boxShadow: '3px 3px 0px #F97316', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: '28px', color: '#F97316' }}>⚠</span></div>
                      <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '22px', fontWeight: 800, marginBottom: '10px' }}>That email doesn&apos;t look real 🤨</h3>
                      <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '14px', color: 'rgba(255,255,255,0.48)', marginBottom: '16px' }}>Looks like a temporary or disposable address. Use your real email — we won&apos;t spam you, promise.</p>
                      <button onClick={() => { setWaitlistStatus('idle'); setEmail(''); }} style={{ padding: '11px 24px', background: '#F97316', color: '#000', border: '2px solid #F97316', fontFamily: "'Space Grotesk', sans-serif", fontSize: '13px', fontWeight: 700, borderRadius: 0, cursor: 'pointer' }}>Try a different email →</button>
                    </div>
                  ) : (
                    <form onSubmit={handleWaitlistSubmit} style={{ width: '100%' }}>
                      <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name (optional)" className="waitlist-input" />
                      <input type="email" required value={email} onChange={(e) => { setEmail(e.target.value); if (waitlistStatus !== 'idle' && waitlistStatus !== 'loading') setWaitlistStatus('idle'); }} placeholder="your@email.com" className={`waitlist-input ${waitlistStatus === 'error' ? 'error' : ''}`} />
                      {waitlistStatus === 'error' && <div style={{ color: '#EF4444', fontSize: '12px', textAlign: 'left', marginBottom: '10px', marginTop: '-4px' }}>Please provide a valid email.</div>}
                      <button type="submit" disabled={waitlistStatus === 'loading'} style={{ width: '100%', padding: '14px', background: '#7C5CFC', color: '#fff', border: '2px solid #7C5CFC', borderRadius: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: '14px', fontWeight: 700, boxShadow: '4px 4px 0px rgba(124,92,252,0.35)', cursor: waitlistStatus === 'loading' ? 'not-allowed' : 'pointer', boxSizing: 'border-box', opacity: waitlistStatus === 'loading' ? 0.6 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'transform 0.1s, box-shadow 0.1s' }} onMouseEnter={(e) => { if (waitlistStatus !== 'loading') { e.currentTarget.style.transform = 'translate(-2px,-2px)'; e.currentTarget.style.boxShadow = '6px 6px 0px rgba(124,92,252,0.35)'; } }} onMouseLeave={(e) => { if (waitlistStatus !== 'loading') { e.currentTarget.style.transform = 'translate(0,0)'; e.currentTarget.style.boxShadow = '4px 4px 0px rgba(124,92,252,0.35)'; } }} onMouseDown={(e) => { if (waitlistStatus !== 'loading') { e.currentTarget.style.transform = 'translate(1px,1px)'; e.currentTarget.style.boxShadow = '2px 2px 0px rgba(124,92,252,0.35)'; } }} onMouseUp={(e) => { if (waitlistStatus !== 'loading') { e.currentTarget.style.transform = 'translate(-2px,-2px)'; e.currentTarget.style.boxShadow = '6px 6px 0px rgba(124,92,252,0.35)'; } }}>
                        {waitlistStatus === 'loading' ? <><div style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }}></div>Claiming...</> : 'Claim Free Core Spot →'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>,
            // Footer & CTA 
            <div key="footer" style={{ width: '100vw', display: 'flex', flexDirection: 'column', height: '100vh', justifyContent: 'flex-end', position: 'relative' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
                <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 50% 60% at 50% 50%, rgba(124,92,252,0.07) 0%, transparent 70%)', pointerEvents: 'none' }}></div>
                <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', padding: '0 20px' }}>
                  <div style={{ maxWidth: '680px', margin: '0 auto 40px auto', fontFamily: "'Space Grotesk', sans-serif", fontSize: 'clamp(24px, 4vw, 46px)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.15 }}>Built for students who are <span style={{ color: '#7C5CFC', fontStyle: 'italic' }}>serious</span> about learning.</div>
                  <button onClick={() => router.push('/signup')} className="hero-btn-primary">Start for free →</button>
                </div>
              </div>
              <footer style={{ background: '#000', borderTop: '1px solid rgba(255,255,255,0.05)', padding: '60px clamp(20px, 5vw, 60px) 40px', position: 'relative', zIndex: 10 }}>
                <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: 'center', textAlign: isMobile ? 'center' : 'left', gap: isMobile ? '32px' : '16px', paddingBottom: '40px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '20px', fontWeight: 800, color: '#7C5CFC', letterSpacing: '-0.02em' }}>retenir</div>
                  <div style={{ fontFamily: "'Space Mono', monospace", color: 'rgba(255,255,255,0.3)', fontSize: '13px' }}>Built by a student, for students 🇨🇦</div>
                  <div style={{ display: 'flex', gap: '32px', flexWrap: 'wrap', justifyContent: 'center' }}>
                    {["Privacy", "Terms", "Cookies", "Contact"].map((link, i) => {
                      let href = "#"; if (link === "Privacy") href = "/privacy"; if (link === "Terms") href = "/terms"; if (link === "Cookies") href = "/cookies"; if (link === "Contact") href = "mailto:support@retenir.app";
                      const linkStyle = { fontFamily: "'Space Grotesk', sans-serif", fontSize: '14px', color: 'rgba(255,255,255,0.3)', textDecoration: 'none', transition: 'color 0.15s' };
                      if (link === "Contact") return <a key={i} href={href} style={linkStyle} onMouseEnter={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.8)'} onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.3)'}>{link}</a>;
                      return <Link key={i} href={href} style={linkStyle} onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.8)')} onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.3)')}>{link}</Link>;
                    })}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', paddingTop: '24px', gap: '8px', textAlign: 'center' }}>
                  <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '12px', color: 'rgba(255,255,255,0.2)' }}>© {currentYear} Shubhang Nath Thakur. All rights reserved.</div>
                  <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '12px', color: 'rgba(255,255,255,0.2)' }}><a href="mailto:support@retenir.app" style={{ color: "inherit", textDecoration: "none" }} onMouseEnter={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.8)'} onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.2)'}>support@retenir.app</a></div>
                </div>
              </footer>
            </div>
          ]} />

        </div>
      </LenisProvider>
    </div>
  );
}