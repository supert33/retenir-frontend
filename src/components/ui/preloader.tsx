'use client';
import React, { useState, useEffect, useRef } from 'react';

/**
 * Preloader — GSAP SVG handwritten "Retenir" animation
 * Uses Playfair Display style letterforms drawn with stroke-dashoffset.
 * On completion, reveals the main content with a smooth clip-path transition.
 */
export function Preloader() {
  const [complete, setComplete] = useState(false);
  const [hidden, setHidden] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    // Dynamic import GSAP to avoid SSR issues
    import('gsap').then(({ gsap }) => {
      const svg = svgRef.current;
      const percentEl = percentRef.current;
      if (!svg || !percentEl) return;

      const paths = svg.querySelectorAll<SVGPathElement>('.letter-path');
      if (paths.length === 0) return;

      // Set initial state — paths hidden
      paths.forEach((path) => {
        const length = path.getTotalLength();
        gsap.set(path, {
          strokeDasharray: length,
          strokeDashoffset: length,
          fill: 'transparent',
          opacity: 1,
        });
      });

      const tl = gsap.timeline({
        onComplete: () => {
          setComplete(true);
          setTimeout(() => setHidden(true), 1200);
        },
      });

      // Animate the percentage counter
      const counter = { val: 0 };
      tl.to(counter, {
        val: 100,
        duration: 2.8,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (percentEl) {
            percentEl.textContent = `${Math.round(counter.val)}`;
          }
        },
      }, 0);

      // Animate each letter path — staggered handwriting effect
      paths.forEach((path, i) => {
        const length = path.getTotalLength();
        const letterDuration = 0.35 + (length / 600) * 0.2;

        tl.to(
          path,
          {
            strokeDashoffset: 0,
            duration: letterDuration,
            ease: 'power2.out',
          },
          0.15 + i * 0.25
        );
      });

      // After handwriting completes, fill in the letters
      tl.to(
        paths,
        {
          fill: '#1a1a1a',
          stroke: 'transparent',
          duration: 0.6,
          ease: 'power2.inOut',
          stagger: 0.04,
        },
        '-=0.3'
      );

      cleanup = () => {
        tl.kill();
      };
    });

    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  if (hidden) return null;

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: '#FAFAF8',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        transition:
          'opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1), transform 1s cubic-bezier(0.4, 0, 0.2, 1)',
        opacity: complete ? 0 : 1,
        transform: complete ? 'scale(1.08)' : 'scale(1)',
        pointerEvents: complete ? 'none' : 'auto',
        overflow: 'hidden',
      }}
    >
      {/* SVG letterforms for "Retenir" */}
      <svg
        ref={svgRef}
        viewBox="0 0 480 80"
        style={{
          width: 'clamp(280px, 40vw, 480px)',
          height: 'auto',
          overflow: 'visible',
        }}
      >
        {/* Hand-drawn Playfair Display-inspired paths for R-e-t-e-n-i-r */}
        {/* R */}
        <path
          className="letter-path"
          d="M 10 70 L 10 12 Q 10 8 14 8 L 35 8 Q 50 8 50 22 Q 50 35 35 38 L 22 38 L 50 70"
          fill="transparent"
          stroke="#1a1a1a"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* e */}
        <path
          className="letter-path"
          d="M 60 48 L 90 48 Q 90 30 75 28 Q 60 28 58 42 Q 56 56 62 64 Q 68 72 82 68"
          fill="transparent"
          stroke="#1a1a1a"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* t */}
        <path
          className="letter-path"
          d="M 105 18 L 105 62 Q 105 70 112 70 L 118 70 M 95 34 L 118 34"
          fill="transparent"
          stroke="#1a1a1a"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* e */}
        <path
          className="letter-path"
          d="M 128 48 L 158 48 Q 158 30 143 28 Q 128 28 126 42 Q 124 56 130 64 Q 136 72 150 68"
          fill="transparent"
          stroke="#1a1a1a"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* n */}
        <path
          className="letter-path"
          d="M 170 70 L 170 30 Q 170 28 175 28 Q 192 28 196 38 L 196 70"
          fill="transparent"
          stroke="#1a1a1a"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* i */}
        <path
          className="letter-path"
          d="M 212 30 L 212 70 M 212 16 L 212 20"
          fill="transparent"
          stroke="#1a1a1a"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* r */}
        <path
          className="letter-path"
          d="M 228 70 L 228 30 Q 228 28 234 28 Q 244 28 248 36"
          fill="transparent"
          stroke="#1a1a1a"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Percentage counter */}
      <div
        style={{
          marginTop: '40px',
          overflow: 'hidden',
        }}
      >
        <span
          ref={percentRef}
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 'clamp(14px, 2vw, 18px)',
            fontWeight: 400,
            color: '#bbb',
            letterSpacing: '0.1em',
            display: 'block',
          }}
        >
          0
        </span>
      </div>

      {/* Subtle tagline */}
      <p
        style={{
          marginTop: '12px',
          fontFamily: "'Crimson Pro', serif",
          fontSize: '14px',
          color: '#ccc',
          letterSpacing: '0.15em',
          textTransform: 'uppercase',
        }}
      >
        Study smarter
      </p>
    </div>
  );
}
