'use client'
import { motion, useScroll, useTransform, useInView } from 'framer-motion'
import { useRef } from 'react'
import Link from 'next/link'

// ─── Manifesto Text Reveal ────────────────────────────────────────────
// Words highlight as they enter the viewport
function ManifestoSection() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.9', 'end 0.3']
  })

  const text = "We believe studying should feel like engineering — precise, intentional, and deeply satisfying. Not chaotic notebooks. Not passive re-reading. Every lecture captured. Every concept mapped. Every memory reinforced at the exact moment it would have been forgotten."

  const words = text.split(' ')

  return (
    <section ref={ref} className="relative py-48 px-6 lg:px-16">
      <div className="max-w-[1100px] mx-auto">
        <motion.p style={{ lineHeight: 1.5 }}>
          {words.map((word, i) => {
            const start = i / words.length
            const end = start + 1 / words.length
            return (
              <Word key={i} progress={scrollYProgress} range={[start, end]}>
                {word}
              </Word>
            )
          })}
        </motion.p>
      </div>
    </section>
  )
}

function Word({ children, progress, range }: {
  children: string
  progress: ReturnType<typeof useScroll>['scrollYProgress']
  range: [number, number]
}) {
  const opacity = useTransform(progress, range, [0.12, 1])

  return (
    <motion.span
      style={{
        opacity,
        fontFamily: "'Instrument Serif', 'Georgia', serif",
        fontSize: 'clamp(1.8rem, 3.5vw, 3.2rem)',
        fontStyle: 'italic',
        color: '#fff',
        marginRight: '0.3em',
        display: 'inline-block',
        lineHeight: 1.4,
      }}
    >
      {children}
    </motion.span>
  )
}

// ─── Feature Cards — Sticky Scroll ───────────────────────────────────
const features = [
  {
    num: '01',
    tagline: 'CAPTURE',
    title: 'Real-time.\nVerbatim.',
    desc: 'No more missing details. Capture verbatim transcripts in real-time using state-of-the-art WebSocket streaming.',
    detail: 'Live audio → text in under 200ms',
  },
  {
    num: '02',
    tagline: 'PROCESS',
    title: 'Structured\nby AI.',
    desc: 'Instant Cornell notes, flashcards, and knowledge graphs. Raw verbatim text transforms into pristine study material.',
    detail: 'GPT-4 powered processing pipeline',
  },
  {
    num: '03',
    tagline: 'MASTER',
    title: 'Never\nforget.',
    desc: 'Spaced repetition built in. We tell you what you\'re about to forget, right before you forget it.',
    detail: 'SM-2 algorithm with adaptive intervals',
  },
]

function FeatureCard({ feature, index }: { feature: typeof features[0]; index: number }) {
  const ref = useRef(null)
  const isInView = useInView(ref, { margin: '-15% 0px -15% 0px', once: false })

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 80 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 80 }}
      transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-[85vh] flex items-center py-24"
      style={{ justifyContent: index % 2 === 0 ? 'flex-start' : 'flex-end' }}
    >
      <div
        className="relative overflow-hidden"
        style={{
          maxWidth: '700px',
          width: '100%',
          padding: 'clamp(32px, 5vw, 64px)',
          border: '1px solid rgba(255,255,255,0.06)',
          background: 'rgba(0,0,0,0.4)',
          backdropFilter: 'blur(20px)',
        }}
      >
        {/* Watermark number */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '-30px',
            right: '20px',
            fontFamily: "'Space Mono', monospace",
            fontSize: 'clamp(120px, 20vw, 220px)',
            fontWeight: 700,
            color: 'rgba(255,255,255,0.02)',
            lineHeight: 1,
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        >
          {feature.num}
        </div>

        {/* Tagline */}
        <div className="flex items-center gap-4 mb-8">
          <span style={{
            fontFamily: "'Space Mono', monospace",
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.2em',
            color: 'rgba(255,255,255,0.5)',
          }}>
            {feature.num}
          </span>
          <span style={{
            width: '40px',
            height: '1px',
            background: 'rgba(255,255,255,0.15)',
          }} />
          <span style={{
            fontFamily: "'Space Mono', monospace",
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.2em',
            color: 'rgba(255,255,255,0.3)',
          }}>
            {feature.tagline}
          </span>
        </div>

        {/* Title */}
        <h2
          style={{
            fontFamily: "'Instrument Serif', 'Georgia', serif",
            fontSize: 'clamp(2.5rem, 5vw, 5rem)',
            fontStyle: 'italic',
            fontWeight: 400,
            lineHeight: 0.95,
            letterSpacing: '-0.02em',
            color: '#fff',
            marginBottom: '1.5rem',
            whiteSpace: 'pre-line',
          }}
        >
          {feature.title}
        </h2>

        {/* Description */}
        <p style={{
          fontFamily: "'Inter', sans-serif",
          fontSize: 'clamp(0.95rem, 1.5vw, 1.1rem)',
          color: 'rgba(255,255,255,0.4)',
          lineHeight: 1.7,
          maxWidth: '480px',
          marginBottom: '2rem',
        }}>
          {feature.desc}
        </p>

        {/* Technical detail */}
        <div style={{
          fontFamily: "'Space Mono', monospace",
          fontSize: '11px',
          letterSpacing: '0.1em',
          color: 'rgba(255,255,255,0.2)',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          paddingTop: '1.5rem',
        }}>
          {feature.detail}
        </div>
      </div>
    </motion.div>
  )
}

// ─── CTA Section ────────────────────────────────────────────────────
function CTASection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { margin: '-20%', once: true })

  return (
    <section ref={ref} className="relative py-48 px-6 lg:px-16">
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-[1100px] mx-auto text-center"
      >
        <h2 style={{
          fontFamily: "'Instrument Serif', 'Georgia', serif",
          fontSize: 'clamp(3.5rem, 8vw, 9rem)',
          fontStyle: 'italic',
          fontWeight: 400,
          lineHeight: 0.9,
          letterSpacing: '-0.03em',
          color: '#fff',
          marginBottom: '2rem',
        }}>
          Built to<br />remember.
        </h2>

        <p style={{
          fontFamily: "'Instrument Serif', 'Georgia', serif",
          fontSize: 'clamp(1rem, 1.5vw, 1.3rem)',
          fontStyle: 'italic',
          color: 'rgba(255,255,255,0.3)',
          maxWidth: '500px',
          margin: '0 auto 4rem',
          lineHeight: 1.6,
        }}>
          Join students treating their coursework like actionable data.
          Claim your early access spot.
        </p>

        {/* Email input — underline style */}
        <div className="flex flex-col sm:flex-row gap-4 max-w-xl mx-auto mb-24 items-stretch">
          <input
            type="email"
            placeholder="name@university.edu"
            style={{
              flex: 1,
              padding: '16px 0',
              background: 'transparent',
              border: 'none',
              borderBottom: '1px solid rgba(255,255,255,0.15)',
              color: '#fff',
              fontFamily: "'Space Mono', monospace",
              fontSize: '14px',
              letterSpacing: '0.05em',
              outline: 'none',
            }}
            className="placeholder:text-white/15 focus:border-b-white/40 transition-colors"
          />
          <button
            style={{
              padding: '16px 40px',
              background: '#fff',
              color: '#000',
              border: 'none',
              fontFamily: "'Space Mono', monospace",
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              cursor: 'pointer',
              transition: 'background 0.3s, color 0.3s',
              flexShrink: 0,
            }}
            className="hover:bg-black hover:text-white hover:outline hover:outline-1 hover:outline-white/30"
          >
            Join Waitlist
          </button>
        </div>

        {/* Divider */}
        <div style={{
          width: '100%',
          height: '1px',
          background: 'rgba(255,255,255,0.06)',
          marginBottom: '3rem',
        }} />

        {/* Footer */}
        <div
          className="flex flex-col md:flex-row justify-between items-center gap-6"
          style={{
            fontFamily: "'Space Mono', monospace",
            fontSize: '10px',
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
            color: 'rgba(255,255,255,0.2)',
          }}
        >
          <div className="flex gap-8">
            <a href="https://twitter.com" className="hover:text-white/60 transition-colors">Twitter</a>
            <a href="https://github.com" className="hover:text-white/60 transition-colors">GitHub</a>
            <a href="https://discord.com" className="hover:text-white/60 transition-colors">Discord</a>
          </div>
          <div>© 2026 Retenir Inc.</div>
          <div className="flex gap-8">
            <Link href="/privacy" className="hover:text-white/60 transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white/60 transition-colors">Terms</Link>
          </div>
        </div>
      </motion.div>
    </section>
  )
}

// ─── Main Export ─────────────────────────────────────────────────────
export function LandingFeatures() {
  return (
    <div className="relative w-full z-10">
      {/* Manifesto */}
      <ManifestoSection />

      {/* Feature cards */}
      <section id="features" className="relative px-6 lg:px-16">
        <div className="max-w-[1400px] mx-auto">
          {features.map((feature, i) => (
            <FeatureCard key={feature.num} feature={feature} index={i} />
          ))}
        </div>
      </section>

      {/* CTA + Footer */}
      <CTASection />
    </div>
  )
}
