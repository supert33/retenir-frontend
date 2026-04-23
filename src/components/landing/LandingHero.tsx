'use client'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef, useEffect, useState } from 'react'
import Link from 'next/link'

// Character-by-character staggered reveal
function AnimatedText({ text, delay = 0, className = '', style = {} }: {
  text: string; delay?: number; className?: string; style?: React.CSSProperties
}) {
  return (
    <span className={className} style={{ display: 'inline-flex', overflow: 'hidden', ...style }}>
      {text.split('').map((char, i) => (
        <motion.span
          key={i}
          initial={{ y: '120%', rotateX: -80 }}
          animate={{ y: '0%', rotateX: 0 }}
          transition={{
            duration: 1.2,
            ease: [0.16, 1, 0.3, 1],
            delay: delay + i * 0.06,
          }}
          style={{ display: 'inline-block', transformOrigin: 'bottom' }}
        >
          {char === ' ' ? '\u00A0' : char}
        </motion.span>
      ))}
    </span>
  )
}

// Magnetic button that warps toward cursor on hover
function MagneticButton({ children, href, variant = 'primary' }: {
  children: React.ReactNode; href: string; variant?: 'primary' | 'secondary'
}) {
  const btnRef = useRef<HTMLAnchorElement>(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })

  const handleMove = (e: React.MouseEvent) => {
    if (!btnRef.current) return
    const rect = btnRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left - rect.width / 2) * 0.3
    const y = (e.clientY - rect.top - rect.height / 2) * 0.3
    setPos({ x, y })
  }

  const handleLeave = () => setPos({ x: 0, y: 0 })

  const isPrimary = variant === 'primary'

  return (
    <motion.div
      animate={{ x: pos.x, y: pos.y }}
      transition={{ type: 'spring', stiffness: 200, damping: 20, mass: 0.5 }}
    >
      <Link
        ref={btnRef}
        href={href}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        className="group relative inline-flex items-center gap-3 overflow-hidden"
        style={{
          padding: isPrimary ? '20px 48px' : '20px 32px',
          background: isPrimary ? '#fff' : 'transparent',
          color: isPrimary ? '#000' : '#fff',
          border: isPrimary ? 'none' : '1px solid rgba(255,255,255,0.15)',
          fontFamily: "'Space Mono', monospace",
          fontSize: '12px',
          fontWeight: 700,
          letterSpacing: '0.15em',
          textTransform: 'uppercase' as const,
          textDecoration: 'none',
          cursor: 'pointer',
          transition: 'color 0.4s, border-color 0.4s',
        }}
      >
        <span style={{ position: 'relative', zIndex: 2 }}>{children}</span>
        {/* Hover fill */}
        <span
          style={{
            position: 'absolute', inset: 0, zIndex: 1,
            background: isPrimary ? '#111' : 'rgba(255,255,255,0.06)',
            transform: 'translateY(101%)',
            transition: 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="group-hover:!translate-y-0"
        />
        <span
          style={{
            position: 'relative', zIndex: 2,
            transition: 'color 0.4s',
          }}
          className={isPrimary ? 'group-hover:!text-white' : ''}
        >
          →
        </span>
      </Link>
    </motion.div>
  )
}

export function LandingHero() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // Small delay so the preloader animation completes
    const timer = setTimeout(() => setMounted(true), 200)
    return () => clearTimeout(timer)
  }, [])

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start']
  })

  const y = useTransform(scrollYProgress, [0, 1], ['0%', '40%'])
  const opacity = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  return (
    <motion.section
      ref={containerRef}
      style={{ y, opacity }}
      className="relative min-h-screen w-full flex flex-col items-center justify-center px-6 lg:px-16"
    >
      {/* Editorial layout */}
      <div className="z-10 w-full max-w-[1400px] flex flex-col items-center text-center">

        {/* Massive title - Instrument Serif italic */}
        {mounted && (
          <h1 style={{
            fontFamily: "'Instrument Serif', 'Georgia', serif",
            fontSize: 'clamp(5rem, 14vw, 16rem)',
            fontWeight: 400,
            fontStyle: 'italic',
            lineHeight: 0.85,
            letterSpacing: '-0.04em',
            color: '#fff',
            marginBottom: '2rem',
          }}>
            <AnimatedText text="Retenir" delay={0.3} />
          </h1>
        )}

        {/* Thin horizontal rule */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1], delay: 1.2 }}
          style={{
            width: '120px',
            height: '1px',
            background: 'rgba(255,255,255,0.2)',
            margin: '0 auto 2rem',
            transformOrigin: 'center',
          }}
        />

        {/* Subtitle — editorial italic */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 1.0 }}
          style={{
            fontFamily: "'Instrument Serif', 'Georgia', serif",
            fontSize: 'clamp(1.1rem, 2vw, 1.6rem)',
            fontStyle: 'italic',
            color: 'rgba(255,255,255,0.4)',
            maxWidth: '600px',
            lineHeight: 1.6,
            marginBottom: '4rem',
          }}
        >
          The study operating system for those who treat
          learning as a science. Capture, structure, remember.
        </motion.p>

        {/* CTAs — magnetic buttons */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 1.3 }}
          className="flex gap-4 items-center flex-wrap justify-center"
        >
          <MagneticButton href="/auth" variant="primary">
            Get Started
          </MagneticButton>
          <MagneticButton href="#features" variant="secondary">
            Learn more
          </MagneticButton>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2, duration: 1 }}
        className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3"
      >
        <span style={{
          fontFamily: "'Space Mono', monospace",
          fontSize: '10px',
          letterSpacing: '0.3em',
          textTransform: 'uppercase',
          color: 'rgba(255,255,255,0.2)',
        }}>
          Scroll
        </span>
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            width: '1px',
            height: '40px',
            background: 'linear-gradient(to bottom, rgba(255,255,255,0.3), transparent)',
          }}
        />
      </motion.div>
    </motion.section>
  )
}
