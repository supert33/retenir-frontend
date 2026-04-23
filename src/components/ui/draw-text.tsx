'use client'
import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'

interface DrawTextProps {
  text: string
  el?: 'h1' | 'h2' | 'h3' | 'div' | 'span' | 'p'
  style?: React.CSSProperties
  className?: string
  delay?: number
  charDelay?: number
  withUnderline?: boolean
  underlineColor?: string
  once?: boolean
}

export function DrawText({
  text, el: El = 'div', style, className,
  delay = 0, charDelay = 0.028,
  withUnderline = false, underlineColor = '#7C5CFC',
  once = true,
}: DrawTextProps) {
  const ref = useRef<HTMLElement>(null)
  const isInView = useInView(ref as React.RefObject<Element>, { once, margin: '-5% 0px' })
  const chars = text.split('')
  const textEndTime = delay + chars.length * charDelay

  return (
    <El
      // @ts-expect-error polymorphic ref
      ref={ref}
      className={className}
      style={{ position: 'relative', display: 'inline', ...style }}
    >
      {chars.map((char, i) => (
        <motion.span
          key={i}
          style={{ display: 'inline-block', whiteSpace: char === ' ' ? 'pre' : undefined }}
          initial={{ opacity: 0, y: 12, rotate: (Math.random() - 0.5) * 5 }}
          animate={isInView ? { opacity: 1, y: 0, rotate: 0 } : {}}
          transition={{ duration: 0.055, delay: delay + i * charDelay, ease: 'easeOut' }}
        >
          {char === ' ' ? '\u00A0' : char}
        </motion.span>
      ))}

      {withUnderline && (
        <motion.span
          aria-hidden
          style={{
            position: 'absolute', left: 0, bottom: -10,
            width: '100%', height: 14,
            display: 'block', pointerEvents: 'none',
          }}
        >
          <svg width="100%" height="14" viewBox="0 0 300 14"
            preserveAspectRatio="none" style={{ display: 'block' }}>
            <motion.path
              d="M0 10 C 40 3, 80 13, 130 8 C 180 3, 220 13, 300 7"
              fill="none" stroke={underlineColor}
              strokeWidth={2.8} strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={isInView ? { pathLength: 1, opacity: 1 } : {}}
              transition={{
                pathLength: { duration: 0.7, delay: textEndTime + 0.05, ease: 'easeInOut' },
                opacity: { duration: 0.01, delay: textEndTime + 0.05 },
              }}
            />
            <motion.path
              d="M0 12 C 60 7, 100 14, 150 10 C 200 6, 260 13, 300 9"
              fill="none" stroke={underlineColor}
              strokeWidth={1.2} strokeLinecap="round" strokeOpacity={0.4}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={isInView ? { pathLength: 1, opacity: 1 } : {}}
              transition={{
                pathLength: { duration: 0.6, delay: textEndTime + 0.15, ease: 'easeInOut' },
                opacity: { duration: 0.01, delay: textEndTime + 0.15 },
              }}
            />
          </svg>
        </motion.span>
      )}
    </El>
  )
}
