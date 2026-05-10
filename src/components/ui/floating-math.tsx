'use client';
import React, { useEffect, useState } from 'react';

/**
 * FloatingMath — playful, colorful, 3D floating math equations
 * Uses CSS 3D perspective transforms for depth, Caveat handwritten font,
 * and scattered color blobs for a childlike/student notebook feel.
 */

const EQUATIONS = [
  'E = mc²',
  '∫ e⁻ˣ² dx',
  'eⁱᵖ + 1 = 0',
  'F = ma',
  'Σ 1/n²',
  'a² + b² = c²',
  'PV = nRT',
  'dy/dx',
  'x = -b ± √Δ / 2a',
  '∇ × E',
  'sin²θ + cos²θ = 1',
  'lim n→∞',
];

// Playful highlighter-ish palette
const EQUATION_COLORS = [
  '#E85D75', // rose
  '#7C5CFC', // purple
  '#F59E0B', // amber
  '#22C55E', // green
  '#3B82F6', // blue
  '#EC4899', // pink
  '#8B5CF6', // violet
  '#14B8A6', // teal
  '#F97316', // orange
  '#6366F1', // indigo
  '#D946EF', // fuchsia
  '#0EA5E9', // sky
];

// Color blob palette (softer/pastel)
const BLOB_COLORS = [
  'rgba(124, 92, 252, 0.08)',  // purple
  'rgba(255, 224, 102, 0.10)', // yellow
  'rgba(168, 230, 207, 0.09)', // mint
  'rgba(255, 179, 186, 0.08)', // rose
  'rgba(135, 206, 235, 0.09)', // sky
  'rgba(221, 160, 221, 0.07)', // plum
  'rgba(249, 115, 22, 0.06)',  // orange
];

interface FloatingEquation {
  id: number;
  text: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
  rotateX: number;
  rotateY: number;
  color: string;
  duration: number;
  delay: number;
  scale: number;
}

interface ColorBlob {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  rotation: number;
  duration: number;
  delay: number;
}

function generateEquations(): FloatingEquation[] {
  const count = 14;
  const equations: FloatingEquation[] = [];

  for (let i = 0; i < count; i++) {
    // Distribute in oval formation around edges
    const angle = (i / count) * Math.PI * 2 + (Math.random() * 0.3 - 0.15);
    const rx = 38 + Math.random() * 12;
    const ry = 32 + Math.random() * 15;

    const x = 50 + Math.cos(angle) * rx;
    const y = 50 + Math.sin(angle) * ry;

    equations.push({
      id: i,
      text: EQUATIONS[i % EQUATIONS.length],
      x: Math.max(3, Math.min(94, x)),
      y: Math.max(3, Math.min(95, y)),
      size: 18 + Math.random() * 32, // 18-50px — varied sizes
      rotation: -30 + Math.random() * 60, // more tilt for playfulness
      rotateX: -15 + Math.random() * 30, // 3D tilt X
      rotateY: -20 + Math.random() * 40, // 3D tilt Y
      color: EQUATION_COLORS[i % EQUATION_COLORS.length],
      duration: 14 + Math.random() * 10, // 14-24s
      delay: Math.random() * -18,
      scale: 0.85 + Math.random() * 0.4, // 0.85-1.25
    });
  }

  return equations;
}

function generateBlobs(): ColorBlob[] {
  const count = 7;
  const blobs: ColorBlob[] = [];

  for (let i = 0; i < count; i++) {
    blobs.push({
      id: i,
      x: 8 + Math.random() * 84,
      y: 5 + Math.random() * 88,
      size: 120 + Math.random() * 280, // 120-400px
      color: BLOB_COLORS[i % BLOB_COLORS.length],
      rotation: Math.random() * 360,
      duration: 25 + Math.random() * 15,
      delay: Math.random() * -10,
    });
  }

  return blobs;
}

export function FloatingMath() {
  const [equations, setEquations] = useState<FloatingEquation[]>([]);
  const [blobs, setBlobs] = useState<ColorBlob[]>([]);

  useEffect(() => {
    setEquations(generateEquations());
    setBlobs(generateBlobs());
  }, []);

  if (equations.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
        perspective: '1200px', // 3D perspective for the whole container
        perspectiveOrigin: '50% 50%',
      }}
    >
      {/* ── Color Blobs ── */}
      {blobs.map((blob) => (
        <div
          key={`blob-${blob.id}`}
          style={{
            position: 'absolute',
            left: `${blob.x}%`,
            top: `${blob.y}%`,
            width: `${blob.size}px`,
            height: `${blob.size * (0.6 + Math.random() * 0.4)}px`,
            borderRadius: '50%',
            background: blob.color,
            filter: 'blur(40px)',
            transform: `translate(-50%, -50%) rotate(${blob.rotation}deg)`,
            animation: `blobFloat ${blob.duration}s ease-in-out ${blob.delay}s infinite`,
            willChange: 'transform',
          }}
        />
      ))}

      {/* ── Floating 3D Equations ── */}
      {equations.map((eq) => (
        <div
          key={eq.id}
          className="floating-eq"
          style={{
            position: 'absolute',
            left: `${eq.x}%`,
            top: `${eq.y}%`,
            fontSize: `${eq.size}px`,
            fontFamily: "'Caveat', cursive",
            fontWeight: 700,
            color: eq.color,
            opacity: 0.15 + (eq.size / 50) * 0.12, // larger = slightly more visible
            whiteSpace: 'nowrap',
            userSelect: 'none',
            transformStyle: 'preserve-3d',
            // CSS 3D: combine rotation + perspective tilt
            transform: `
              translate(-50%, -50%)
              scale(${eq.scale})
              rotateX(${eq.rotateX}deg)
              rotateY(${eq.rotateY}deg)
              rotateZ(${eq.rotation}deg)
            `,
            // 3D depth shadow — layered for bold pop
            textShadow: `
              1px 2px 0px ${eq.color}22,
              2px 4px 0px ${eq.color}15,
              3px 6px 8px rgba(0,0,0,0.04)
            `,
            letterSpacing: '0.02em',
            animation: `eqFloat${eq.id % 3} ${eq.duration}s ease-in-out ${eq.delay}s infinite`,
            willChange: 'transform',
          }}
        >
          {eq.text}
        </div>
      ))}

      <style>{`
        @keyframes eqFloat0 {
          0%, 100% { transform: translate(-50%, -50%) translateY(0px) translateZ(0px); }
          25% { transform: translate(-50%, -50%) translateY(-12px) translateZ(20px) rotateY(5deg); }
          50% { transform: translate(-50%, -50%) translateY(-6px) translateZ(10px) rotateX(3deg); }
          75% { transform: translate(-50%, -50%) translateY(-14px) translateZ(15px) rotateY(-3deg); }
        }
        @keyframes eqFloat1 {
          0%, 100% { transform: translate(-50%, -50%) translateY(0px) translateZ(0px); }
          30% { transform: translate(-50%, -50%) translateY(-10px) translateX(8px) translateZ(25px); }
          60% { transform: translate(-50%, -50%) translateY(6px) translateX(-5px) translateZ(12px); }
        }
        @keyframes eqFloat2 {
          0%, 100% { transform: translate(-50%, -50%) translateY(0px) rotateZ(0deg); }
          35% { transform: translate(-50%, -50%) translateY(-16px) translateZ(18px) rotateZ(3deg); }
          70% { transform: translate(-50%, -50%) translateY(4px) translateZ(8px) rotateZ(-2deg); }
        }
        @keyframes blobFloat {
          0%, 100% { transform: translate(-50%, -50%) scale(1); }
          33% { transform: translate(-50%, -50%) scale(1.08) translateX(10px); }
          66% { transform: translate(-50%, -50%) scale(0.95) translateY(-8px); }
        }
      `}</style>
    </div>
  );
}
