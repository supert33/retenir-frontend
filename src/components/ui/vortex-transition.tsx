'use client'
import { useRef, useEffect } from 'react'
import { useInView } from 'framer-motion'

interface VortexProps {
  onComplete?: () => void
}

export function VortexTransition({ onComplete }: VortexProps) {
  const ref = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const isInView = useInView(ref, { once: true, margin: '-40% 0px' })
  const hasPlayed = useRef(false)

  useEffect(() => {
    if (!isInView || hasPlayed.current) return
    hasPlayed.current = true

    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
    canvas.style.opacity = '1'

    const W = canvas.width, H = canvas.height
    const startTime = performance.now()
    let raf = 0

    const draw = (now: number) => {
      const t = (now - startTime) / 1000  

      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, W, H)

      if (t < 0.6) {
        const progress = t / 0.6  
        const numRings = 14
        for (let i = 0; i < numRings; i++) {
          const frac = i / numRings
          const radius = (1 - frac) * Math.min(W, H) * 0.7 * (1 - progress * 0.85)
          const rotAngle = frac * Math.PI * 8 + progress * Math.PI * 4
          const alpha = (1 - frac) * 0.6 * (1 - progress * 0.3)

          ctx.beginPath()
          ctx.arc(W / 2, H / 2, radius, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(${80 + frac * 40}, ${20 + frac * 20}, ${200 + frac * 55}, ${alpha})`
          ctx.lineWidth = 1.5 + (1 - frac) * 2
          ctx.stroke()

          ctx.beginPath()
          ctx.moveTo(
            W / 2 + Math.cos(rotAngle) * radius,
            H / 2 + Math.sin(rotAngle) * radius
          )
          ctx.lineTo(
            W / 2 + Math.cos(rotAngle + 0.3) * radius * 0.7,
            H / 2 + Math.sin(rotAngle + 0.3) * radius * 0.7
          )
          ctx.strokeStyle = `rgba(124, 92, 252, ${alpha * 0.8})`
          ctx.lineWidth = 1
          ctx.stroke()
        }

        const centerR = progress * 80
        const grad = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, centerR)
        grad.addColorStop(0, 'rgba(124,92,252,0.9)')
        grad.addColorStop(1, 'rgba(124,92,252,0)')
        ctx.beginPath()
        ctx.arc(W / 2, H / 2, centerR, 0, Math.PI * 2)
        ctx.fillStyle = grad
        ctx.fill()
      } else if (t < 0.68) {
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, W, H)
      } else if (t < 0.9) {
        const fadeAlpha = 1 - (t - 0.68) / 0.22
        canvas.style.opacity = String(Math.max(0, fadeAlpha))
      } else {
        canvas.style.opacity = '0'
        cancelAnimationFrame(raf)
        onComplete?.()
        return
      }

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [isInView, onComplete])

  return (
    <div ref={ref} style={{ position: 'relative', height: '100px', width: '100%', overflow: 'visible', margin: '140px 0' }}>
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed', inset: 0,
          zIndex: 50, pointerEvents: 'none',
          opacity: 0, transition: 'none',
        }}
      />
    </div>
  )
}
