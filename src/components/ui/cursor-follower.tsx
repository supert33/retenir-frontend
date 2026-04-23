'use client'
import React, { useRef, useEffect, useCallback } from 'react'

export function CursorFollower() {
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const pos = useRef({ x: -100, y: -100 })
  const target = useRef({ x: -100, y: -100 })
  const scale = useRef(1)
  const targetScale = useRef(1)
  const animRef = useRef<number>(0)
  const visibleRef = useRef(false)

  const animate = useCallback(() => {
    pos.current.x += (target.current.x - pos.current.x) * 0.1
    pos.current.y += (target.current.y - pos.current.y) * 0.1
    scale.current += (targetScale.current - scale.current) * 0.12

    if (dotRef.current) {
      dotRef.current.style.transform = `translate(${target.current.x - 3}px, ${target.current.y - 3}px)`
      dotRef.current.style.opacity = visibleRef.current ? '1' : '0'
    }
    if (ringRef.current) {
      ringRef.current.style.transform = `translate(${pos.current.x - 18}px, ${pos.current.y - 18}px) scale(${scale.current})`
      ringRef.current.style.opacity = visibleRef.current ? '1' : '0'
    }

    animRef.current = requestAnimationFrame(animate)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(pointer: coarse)').matches) return

    const handleMove = (e: MouseEvent) => {
      target.current = { x: e.clientX, y: e.clientY }
      if (!visibleRef.current) visibleRef.current = true
    }

    const handleEnter = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('button, a, [role="button"], input')) {
        targetScale.current = 2
      }
    }

    const handleLeave = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('button, a, [role="button"], input')) {
        targetScale.current = 1
      }
    }

    const handleOut = () => { visibleRef.current = false }
    const handleOver = () => { visibleRef.current = true }

    window.addEventListener('mousemove', handleMove)
    document.addEventListener('mouseover', handleEnter, true)
    document.addEventListener('mouseout', handleLeave, true)
    document.documentElement.addEventListener('mouseleave', handleOut)
    document.documentElement.addEventListener('mouseenter', handleOver)

    animRef.current = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(animRef.current)
      window.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseover', handleEnter, true)
      document.removeEventListener('mouseout', handleLeave, true)
      document.documentElement.removeEventListener('mouseleave', handleOut)
      document.documentElement.removeEventListener('mouseenter', handleOver)
    }
  }, [animate])

  return (
    <>
      {/* Inner dot — white, not purple */}
      <div
        ref={dotRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          background: '#fff',
          pointerEvents: 'none',
          zIndex: 99998,
          opacity: 0,
          transition: 'opacity 0.3s',
          mixBlendMode: 'difference',
        }}
      />
      {/* Outer ring — subtle white */}
      <div
        ref={ringRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          pointerEvents: 'none',
          zIndex: 99997,
          opacity: 0,
          transition: 'opacity 0.3s, border-color 0.3s',
        }}
      />
    </>
  )
}
