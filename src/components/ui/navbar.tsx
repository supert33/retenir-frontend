'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'

export const Navbar = () => {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 80)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <nav
      style={{
        position: 'fixed',
        top: 0,
        zIndex: 50,
        width: '100%',
        transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        borderBottom: scrolled ? '1px solid rgba(255,255,255,0.06)' : '1px solid transparent',
        backdropFilter: scrolled ? 'blur(12px)' : 'none',
        background: scrolled ? 'rgba(5,5,5,0.5)' : 'transparent',
      }}
    >
      <div
        style={{
          maxWidth: '1600px',
          margin: '0 auto',
          padding: '0 40px',
          height: '80px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Logo — just text, no circle */}
        <Link
          href="/landing"
          style={{
            fontFamily: "'Instrument Serif', 'Georgia', serif",
            fontSize: '22px',
            fontStyle: 'italic',
            color: '#fff',
            textDecoration: 'none',
            letterSpacing: '-0.02em',
          }}
        >
          Retenir
        </Link>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-10">
          {['Features', 'Pricing'].map((label) => (
            <Link
              key={label}
              href={`#${label.toLowerCase()}`}
              className="relative group"
              style={{
                fontFamily: "'Space Mono', monospace",
                fontSize: '11px',
                fontWeight: 400,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: 'rgba(255,255,255,0.4)',
                textDecoration: 'none',
                transition: 'color 0.3s',
              }}
            >
              <span className="group-hover:text-white/80 transition-colors">{label}</span>
              {/* Underline on hover */}
              <span
                className="absolute -bottom-1 left-0 w-0 h-px bg-white/30 group-hover:w-full transition-all duration-300"
              />
            </Link>
          ))}
        </div>

        {/* CTA */}
        <div className="flex items-center gap-6">
          <Link
            href="/auth"
            className="hidden sm:inline-block"
            style={{
              fontFamily: "'Space Mono', monospace",
              fontSize: '11px',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'rgba(255,255,255,0.4)',
              textDecoration: 'none',
              transition: 'color 0.3s',
            }}
          >
            <span className="hover:text-white/80 transition-colors">Log in</span>
          </Link>
          <Link
            href="/auth"
            style={{
              fontFamily: "'Space Mono', monospace",
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: '#000',
              background: '#fff',
              padding: '12px 24px',
              textDecoration: 'none',
              transition: 'background 0.3s, color 0.3s',
            }}
            className="hover:bg-transparent hover:text-white hover:outline hover:outline-1 hover:outline-white/30"
          >
            Get Started
          </Link>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
