'use client'
import React, { useState, useEffect, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { Preloader } from '@/components/ui/preloader'
import { CursorFollower } from '@/components/ui/cursor-follower'
import { Navbar } from '@/components/ui/navbar'
import { Instrument_Serif, Inter, Space_Mono } from 'next/font/google'
import { LiquidBackground } from '@/components/landing/LiquidBackground'
import { LandingHero } from '@/components/landing/LandingHero'
import { LandingFeatures } from '@/components/landing/LandingFeatures'
import Lenis from 'lenis'

const instrumentSerif = Instrument_Serif({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-instrument',
  style: ['normal', 'italic'],
})
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const spaceMono = Space_Mono({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-space',
})

export default function LandingPage() {
  const [preloaderDone, setPreloaderDone] = useState(false)
  const lenisRef = useRef<Lenis | null>(null)

  // Initialize Lenis smooth scroll
  useEffect(() => {
    if (!preloaderDone) return

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
    })

    lenisRef.current = lenis

    function raf(time: number) {
      lenis.raf(time)
      requestAnimationFrame(raf)
    }
    requestAnimationFrame(raf)

    return () => {
      lenis.destroy()
    }
  }, [preloaderDone])

  // Control body overflow
  useEffect(() => {
    document.body.style.backgroundColor = '#050505'
    document.body.style.overflow = preloaderDone ? 'auto' : 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [preloaderDone])

  return (
    <div
      className={`bg-[#050505] text-white min-h-screen w-full relative ${instrumentSerif.variable} ${inter.variable} ${spaceMono.variable}`}
    >
      {/* Preloader */}
      {!preloaderDone && <Preloader onComplete={() => setPreloaderDone(true)} />}

      {/* Custom cursor */}
      <CursorFollower />

      {preloaderDone && (
        <>
          {/* Fixed Background Canvas */}
          <div className="fixed inset-0 z-0 pointer-events-none bg-black">
            <Canvas
              camera={{ position: [0, 0, 1] }}
              gl={{ antialias: false, alpha: false }}
              dpr={[1, 1.5]}
            >
              <LiquidBackground />
            </Canvas>
          </div>

          {/* Full-screen noise/grain overlay */}
          <div
            className="fixed inset-0 z-[1] pointer-events-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
              opacity: 0.03,
              mixBlendMode: 'overlay',
            }}
          />

          {/* Subtle grid lines overlay */}
          <div
            className="fixed inset-0 z-[2] pointer-events-none"
            style={{
              backgroundImage: `
                linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)
              `,
              backgroundSize: '80px 80px',
            }}
          />

          {/* Navbar */}
          <div className="fixed top-0 left-0 w-full z-50 pointer-events-none">
            <div className="pointer-events-auto">
              <Navbar />
            </div>
          </div>

          {/* DOM OVERLAY (Scrollable content) */}
          <div className="relative z-10 w-full">
            <LandingHero />
            <LandingFeatures />
          </div>
        </>
      )}
    </div>
  )
}