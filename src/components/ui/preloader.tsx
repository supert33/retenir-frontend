'use client'
import { useEffect, useRef, useCallback } from 'react'

// ─── Types ────────────────────────────────────────────────────────────
interface Node {
  x: number; y: number
  px: number; py: number
  ox: number; oy: number
  pinned: boolean
}

interface ClothPage {
  nodes: Node[][]
  cols: number; rows: number
  cx: number; cy: number
  angle: number
  opacity: number
  scale: number
  depth: number // z-ordering
  phase: 'entering' | 'floating' | 'converging' | 'tearing'
  velX: number; velY: number
  rotVel: number
  tearProgress: number // 0→1 for the chosen "tear" page
  isTearTarget: boolean
}

// ─── Verlet Physics ───────────────────────────────────────────────────
const GRAVITY = 0.06
const DAMPING = 0.992
const ITERATIONS = 6
const REST_H = 14
const REST_V = 18

function verletStep(nodes: Node[][], cols: number, rows: number, wind: { x: number; y: number }) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const n = nodes[r][c]
      if (n.pinned) continue
      const vx = (n.x - n.px) * DAMPING
      const vy = (n.y - n.py) * DAMPING
      n.px = n.x
      n.py = n.y
      n.x += vx + wind.x * 0.008
      n.y += vy + GRAVITY + wind.y * 0.008
    }
  }
  for (let iter = 0; iter < ITERATIONS; iter++) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (c < cols - 1) solveConstraint(nodes[r][c], nodes[r][c + 1], REST_H)
        if (r < rows - 1) solveConstraint(nodes[r][c], nodes[r + 1][c], REST_V)
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const n = nodes[r][c]
        if (n.pinned) { n.x = n.ox; n.y = n.oy }
      }
    }
  }
}

function solveConstraint(a: Node, b: Node, rest: number) {
  const dx = b.x - a.x, dy = b.y - a.y
  const dist = Math.sqrt(dx * dx + dy * dy) || 0.001
  const diff = (dist - rest) / dist * 0.5
  if (!a.pinned) { a.x += dx * diff; a.y += dy * diff }
  if (!b.pinned) { b.x -= dx * diff; b.y -= dy * diff }
}

// ─── Draw a Cloth Page ────────────────────────────────────────────────
function drawPage(ctx: CanvasRenderingContext2D, page: ClothPage) {
  const { nodes, cols, rows, opacity, tearProgress, isTearTarget } = page
  ctx.save()
  ctx.globalAlpha = opacity

  // Paper quads
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const tl = nodes[r][c], tr = nodes[r][c + 1]
      const bl = nodes[r + 1][c], br = nodes[r + 1][c + 1]

      ctx.beginPath()
      ctx.moveTo(tl.x, tl.y)
      ctx.lineTo(tr.x, tr.y)
      ctx.lineTo(br.x, br.y)
      ctx.lineTo(bl.x, bl.y)
      ctx.closePath()

      // Lighting gradient based on normal
      const nx = (tr.x - tl.x + br.x - bl.x) * 0.5
      const ny = (tr.y - tl.y + br.y - bl.y) * 0.5
      const shade = Math.max(0.85, Math.min(1, 0.92 + ny * 0.002))
      const base = Math.floor(shade * 246)
      
      ctx.fillStyle = `rgb(${base}, ${base - 2}, ${base - 6})`
      ctx.fill()

      ctx.strokeStyle = 'rgba(0,0,0,0.04)'
      ctx.lineWidth = 0.5
      ctx.stroke()
    }
  }

  // Ruled lines
  ctx.strokeStyle = 'rgba(140, 170, 210, 0.4)'
  ctx.lineWidth = 0.7
  const linePositions = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]
  for (const frac of linePositions) {
    const rowF = frac * (rows - 1)
    const r0 = Math.floor(rowF)
    const t = rowF - r0
    if (r0 >= rows - 1) continue
    ctx.beginPath()
    for (let c = 1; c < cols; c++) {
      const x = nodes[r0][c].x * (1 - t) + nodes[r0 + 1][c].x * t
      const y = nodes[r0][c].y * (1 - t) + nodes[r0 + 1][c].y * t
      if (c === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  // Red margin line
  const mc = Math.floor(0.12 * (cols - 1))
  ctx.strokeStyle = 'rgba(220, 100, 100, 0.35)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  for (let r = 0; r < rows; r++) {
    if (r === 0) ctx.moveTo(nodes[r][mc].x, nodes[r][mc].y)
    else ctx.lineTo(nodes[r][mc].x, nodes[r][mc].y)
  }
  ctx.stroke()

  // Fake handwritten text squiggles
  ctx.fillStyle = 'rgba(30, 30, 40, 0.35)'
  ctx.font = '9px monospace'
  for (const frac of [0.25, 0.35, 0.45, 0.55, 0.65, 0.75]) {
    const rowF = frac * (rows - 1)
    const r0 = Math.min(Math.floor(rowF), rows - 2)
    const t = rowF - r0
    const startCol = mc + 1
    for (let c = startCol; c < cols - 2; c += 2) {
      const x = nodes[r0][c].x * (1 - t) + nodes[r0 + 1][c].x * t
      const y = nodes[r0][c].y * (1 - t) + nodes[r0 + 1][c].y * t
      const chars = '■■■■ ■■ ■■■'
      ctx.fillText(chars, x, y)
    }
  }

  // If this is the tear target, draw the rip effect
  if (isTearTarget && tearProgress > 0) {
    ctx.globalCompositeOperation = 'destination-out'
    const centerX = (nodes[Math.floor(rows / 2)][Math.floor(cols / 2)].x)
    const centerY = (nodes[Math.floor(rows / 2)][Math.floor(cols / 2)].y)
    const maxRadius = Math.max(ctx.canvas.width, ctx.canvas.height) * 1.5
    const radius = tearProgress * maxRadius

    // Jagged tear edge
    ctx.beginPath()
    const segments = 64
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2
      const jagged = 1 + (Math.sin(angle * 13) * 0.08 + Math.sin(angle * 7) * 0.05) * (1 - tearProgress)
      const r = radius * jagged
      const px = centerX + Math.cos(angle) * r
      const py = centerY + Math.sin(angle) * r
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
  }

  ctx.restore()
}

// ─── Create a Page ────────────────────────────────────────────────────
function createPage(W: number, H: number, index: number, total: number): ClothPage {
  const COLS = 8, ROWS = 11
  const PAGE_W = 130, PAGE_H = 175

  // Distribute pages in a loose cluster
  const cx = W * 0.3 + Math.random() * W * 0.4
  const cy = H * 0.2 + Math.random() * H * 0.6
  const angle = (Math.random() - 0.5) * 1.2

  const cos = Math.cos(angle), sin = Math.sin(angle)
  const nodes: Node[][] = []
  for (let r = 0; r < ROWS; r++) {
    nodes[r] = []
    for (let c = 0; c < COLS; c++) {
      const lx = (c / (COLS - 1) - 0.5) * PAGE_W
      const ly = (r / (ROWS - 1) - 0.5) * PAGE_H
      const rx = lx * cos - ly * sin + cx
      const ry = lx * sin + ly * cos + cy
      nodes[r][c] = { x: rx, y: ry, px: rx, py: ry, ox: rx, oy: ry, pinned: false }
    }
  }

  return {
    nodes, cols: COLS, rows: ROWS,
    cx, cy, angle,
    opacity: 0, scale: 1,
    depth: index,
    phase: 'entering',
    velX: (Math.random() - 0.5) * 2,
    velY: (Math.random() - 0.5) * 1.5,
    rotVel: (Math.random() - 0.5) * 0.02,
    tearProgress: 0,
    isTearTarget: index === Math.floor(total / 2), // Middle page tears
  }
}

// ─── Props ────────────────────────────────────────────────────────────
interface PreloaderProps { onComplete: () => void }

export function Preloader({ onComplete }: PreloaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const mouseRef = useRef({ x: 0, y: 0, vx: 0, vy: 0 })
  const rafRef = useRef(0)
  const completedRef = useRef(false)

  const handleComplete = useCallback(() => {
    if (completedRef.current) return
    completedRef.current = true
    onComplete()
  }, [onComplete])

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    let W = canvas.width = window.innerWidth
    let H = canvas.height = window.innerHeight

    const PAGE_COUNT = 12
    const pages: ClothPage[] = Array.from({ length: PAGE_COUNT }, (_, i) => createPage(W, H, i, PAGE_COUNT))
    const wind = { x: 0, y: 0 }
    const startTime = performance.now()
    let globalOpacity = 1

    // Timeline:
    // 0-0.8s:   Pages fade in chaotically
    // 0.8-2.5s: Floating chaos with mouse interaction
    // 2.5-3.5s: Pages converge toward center
    // 3.5-4.5s: Center page tears open, revealing "RETENIR"
    // 4.5-5.5s: Everything fades out

    const loop = (now: number) => {
      const t = (now - startTime) / 1000
      ctx.clearRect(0, 0, W, H)

      // Dark background
      ctx.fillStyle = `rgba(5, 5, 5, ${globalOpacity})`
      ctx.fillRect(0, 0, W, H)

      // Sort by depth for layering
      const sorted = [...pages].sort((a, b) => a.depth - b.depth)

      for (const page of sorted) {
        const entryDelay = pages.indexOf(page) * 0.06

        // Phase transitions
        if (t < entryDelay) continue

        if (t < 0.8 + entryDelay) {
          page.phase = 'entering'
          page.opacity = Math.min(0.9, (t - entryDelay) / 0.5)
        } else if (t < 2.5) {
          page.phase = 'floating'
          page.opacity = 0.88
        } else if (t < 3.8) {
          page.phase = 'converging'
        } else {
          page.phase = 'tearing'
        }

        // Physics per phase
        if (page.phase === 'floating') {
          // Mouse repulsion
          const mx = mouseRef.current.x, my = mouseRef.current.y
          for (let r = 0; r < page.rows; r++) {
            for (let c = 0; c < page.cols; c++) {
              const n = page.nodes[r][c]
              const dx = n.x - mx, dy = n.y - my
              const d = Math.sqrt(dx * dx + dy * dy)
              if (d < 150 && d > 0) {
                const force = (150 - d) / 150 * 1.2
                n.x += dx / d * force
                n.y += dy / d * force
              }
            }
          }

          // Gentle drift
          for (let r = 0; r < page.rows; r++) {
            for (let c = 0; c < page.cols; c++) {
              const n = page.nodes[r][c]
              n.x += page.velX * 0.15
              n.y += page.velY * 0.1 + Math.sin(t * 2 + pages.indexOf(page)) * 0.3
            }
          }

          // Soft anchor springs
          const tl = page.nodes[0][0], tr = page.nodes[0][page.cols - 1]
          for (const n of [tl, tr]) {
            n.x += (n.ox - n.x) * 0.003
            n.y += (n.oy - n.y) * 0.003
          }

          verletStep(page.nodes, page.cols, page.rows, wind)

        } else if (page.phase === 'converging') {
          // All pages pull toward center
          const targetX = W / 2
          const targetY = H / 2
          const speed = 0.04 + (t - 2.5) * 0.03

          for (let r = 0; r < page.rows; r++) {
            for (let c = 0; c < page.cols; c++) {
              const n = page.nodes[r][c]
              n.x += (targetX + (c - page.cols / 2) * REST_H * 0.8 - n.x) * speed
              n.y += (targetY + (r - page.rows / 2) * REST_V * 0.8 - n.y) * speed
            }
          }

          // Non-tear pages start fading
          if (!page.isTearTarget) {
            page.opacity = Math.max(0, page.opacity - 0.015)
          }

        } else if (page.phase === 'tearing') {
          if (page.isTearTarget) {
            // Tear open from center!
            page.tearProgress = Math.min(1, page.tearProgress + 0.02)
            page.opacity = Math.max(0, 1 - page.tearProgress * 0.5)
          } else {
            page.opacity = Math.max(0, page.opacity - 0.04)
          }
        }

        drawPage(ctx, page)
      }

      // Show "RETENIR" text when tear is progressing
      if (textRef.current) {
        const tearPage = pages.find(p => p.isTearTarget)
        if (tearPage && tearPage.tearProgress > 0.1) {
          textRef.current.style.opacity = String(Math.min(1, (tearPage.tearProgress - 0.1) * 2))
          textRef.current.style.transform = `scale(${0.8 + tearPage.tearProgress * 0.2})`
        }
      }

      // Fade out everything after tear
      if (t > 5.0) {
        globalOpacity = Math.max(0, globalOpacity - 0.03)
        if (containerRef.current) {
          containerRef.current.style.opacity = String(globalOpacity)
        }
      }

      if (globalOpacity <= 0) {
        cancelAnimationFrame(rafRef.current)
        handleComplete()
        return
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)

    let prevMx = 0, prevMy = 0
    const onMouse = (e: MouseEvent) => {
      mouseRef.current.vx = e.clientX - prevMx
      mouseRef.current.vy = e.clientY - prevMy
      mouseRef.current.x = e.clientX
      mouseRef.current.y = e.clientY
      prevMx = e.clientX
      prevMy = e.clientY

      wind.x = (e.movementX || 0) * 0.04
      wind.y = (e.movementY || 0) * 0.04
    }

    const onResize = () => {
      W = canvas.width = window.innerWidth
      H = canvas.height = window.innerHeight
    }

    window.addEventListener('mousemove', onMouse)
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('mousemove', onMouse)
      window.removeEventListener('resize', onResize)
    }
  }, [handleComplete])

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed', inset: 0, zIndex: 99999,
        background: '#050505', pointerEvents: 'all',
      }}
    >
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0 }} />

      {/* RETENIR text revealed through the tear */}
      <div
        ref={textRef}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0,
          transition: 'transform 0.3s ease-out',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      >
        <span
          style={{
            fontFamily: "'Instrument Serif', 'Georgia', serif",
            fontSize: 'clamp(4rem, 12vw, 14rem)',
            fontWeight: 400,
            fontStyle: 'italic',
            color: 'white',
            letterSpacing: '-0.03em',
            lineHeight: 1,
            textShadow: '0 0 80px rgba(255,255,255,0.1)',
          }}
        >
          Retenir
        </span>
      </div>
    </div>
  )
}
