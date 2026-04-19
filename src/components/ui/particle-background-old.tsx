'use client';
import React, { useRef, useEffect, useCallback } from 'react';

const GLYPHS = [
  '∫', 'Σ', 'π', 'Δ', '∞', '√', '≈', '∂', 'θ', 'λ', 'α', 'β', 'μ', 'φ', '∇',
  'H₂O', 'CO₂', 'E=mc²', 'F=ma', 'PV=nRT', 'ΔG',
  'R', 'E', 'T', 'N', 'I',
  '✏', '📎', '📐', '🔬', '⚗', '📖', '💡', '📝',
  'dx', 'dy', 'lim', 'log', 'sin', 'cos',
];

interface Debris {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  glyph: string;
  rotation: { x: number; y: number; z: number };
  rotSpeed: { x: number; y: number; z: number };
  size: number;
  isEmoji: boolean;
}

function createDebris(): Debris {
  const glyph = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
  const isEmoji = /[\u{1F000}-\u{1FFFF}]|[✏📎📐🔬⚗📖💡📝]/u.test(glyph);
  
  // Randomly distribute in a large conceptual 3D space
  const w = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const h = typeof window !== 'undefined' ? window.innerHeight : 800;
  
  return {
    x: (Math.random() - 0.5) * w * 3, // wide spread
    y: (Math.random() - 0.5) * h * 3,
    z: Math.random() * 2.5 + 0.5, // Z ranges from 0.5 (near) to 3.0 (far)
    vx: (Math.random() - 0.5) * 1.5,
    vy: (Math.random() - 0.5) * 1.5,
    vz: (Math.random() - 0.5) * 0.01,
    glyph,
    rotation: { x: Math.random() * Math.PI, y: Math.random() * Math.PI, z: Math.random() * Math.PI },
    rotSpeed: { 
      x: (Math.random() - 0.5) * 0.02, 
      y: (Math.random() - 0.5) * 0.02, 
      z: (Math.random() - 0.5) * 0.02 
    },
    size: isEmoji ? 24 + Math.random() * 30 : 20 + Math.random() * 24,
    isEmoji,
  };
}

export function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const debrisRef = useRef<Debris[]>([]);
  const animRef = useRef<number>(0);
  const dimensionsRef = useRef({ w: 0, h: 0 });
  const mouseRef = useRef({ x: -1000, y: -1000 });

  const initDebris = useCallback(() => {
    debrisRef.current = Array.from({ length: 150 }, () => createDebris());
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => { mouseRef.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener('mousemove', handler);
    return () => window.removeEventListener('mousemove', handler);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.scale(dpr, dpr);
      dimensionsRef.current = { w, h };
      if (debrisRef.current.length === 0) initDebris();
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      if (document.hidden) {
        animRef.current = requestAnimationFrame(draw);
        return;
      }

      const { w, h } = dimensionsRef.current;
      const centerX = w / 2;
      const centerY = h / 2;

      ctx.clearRect(0, 0, w, h);

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      // Sort by Z for proper 3D rendering occlusion
      debrisRef.current.sort((a, b) => b.z - a.z);

      debrisRef.current.forEach((d) => {
        // Move
        d.x += d.vx;
        d.y += d.vy;
        d.z += d.vz;

        // Wrap around boundaries
        const worldW = w * 3;
        const worldH = h * 3;
        if (d.x < -worldW / 2) d.x = worldW / 2;
        if (d.x > worldW / 2) d.x = -worldW / 2;
        if (d.y < -worldH / 2) d.y = worldH / 2;
        if (d.y > worldH / 2) d.y = -worldH / 2;
        
        // Bounce Z
        if (d.z < 0.5) { d.z = 0.5; d.vz *= -1; }
        if (d.z > 3.0) { d.z = 3.0; d.vz *= -1; }

        // Perspective scaling
        const perspective = 1 / d.z;
        let screenX = centerX + d.x * perspective;
        let screenY = centerY + d.y * perspective;

        // Mouse interaction
        const dxMouse = mx - screenX;
        const dyMouse = my - screenY;
        const distSq = dxMouse * dxMouse + dyMouse * dyMouse;
        if (distSq < 22500) { // 150 * 150 radius
          const distMouse = Math.sqrt(distSq);
          const force = (150 - distMouse) / 150;
          const pushX = -(dxMouse / distMouse) * force * 15;
          const pushY = -(dyMouse / distMouse) * force * 15;
          screenX += pushX;
          screenY += pushY;
        }

        // Apply Rotations
        d.rotation.x += d.rotSpeed.x;
        d.rotation.y += d.rotSpeed.y;
        d.rotation.z += d.rotSpeed.z;

        // Rendering sizes/opacities relative to depth
        const renderSize = d.size * perspective;
        // Fade out slightly when far away (Z->3.0)
        let opacity = Math.max(0.1, 1.2 - d.z / 2.5);
        if (opacity > 0.8) opacity = 0.8;

        const baseSize = d.isEmoji ? 24 : 20;
        const scaleFactor = renderSize / baseSize;
        
        ctx.save();
        ctx.translate(screenX, screenY);
        ctx.scale(scaleFactor, scaleFactor);
        ctx.globalAlpha = opacity;

        // Draw 3D-like text with multiple layers to create depth (extrusion)
        const depthLayers = 5;
        const depthStep = 0.5; // distance between layers

        for (let i = depthLayers; i >= 0; i--) {
          ctx.save();
          // Offset each layer to simulate depth based on rotation
          const offsetX = Math.sin(d.rotation.y) * i * depthStep;
          const offsetY = Math.sin(d.rotation.x) * i * depthStep;
          ctx.translate(offsetX, offsetY);
          
          // Apply standard 2D rotation for the face
          ctx.rotate(d.rotation.z);
          
          // Scale to fake front-face vs back-face rotation
          const scaleX = Math.cos(d.rotation.x);
          const scaleY = Math.cos(d.rotation.y);
          ctx.scale(scaleX, scaleY);
          
          if (d.isEmoji) {
            ctx.font = `24px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            // For emojis, we can only really fake depth by drawing it darker/smaller, 
            // but multiple overlapping emojis usually do the trick
            if (i > 0) {
              ctx.filter = 'brightness(0.5)'; // darken back layers
            }
            ctx.fillText(d.glyph, 0, 0);
          } else {
            const purpleTint = d.glyph.length === 1 && 'RETNIR'.includes(d.glyph);
            ctx.font = `600 20px 'Space Mono', monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            if (i === 0) {
              // Front face
              ctx.fillStyle = purpleTint ? '#7C5CFC' : '#ffffff';
            } else {
              // Side/extruded faces - darker to simulate shadows
              ctx.fillStyle = purpleTint ? '#4B37A0' : '#888888';
            }
            ctx.fillText(d.glyph, 0, 0);
          }
          ctx.restore();
        }

        ctx.restore();
      });

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [initDebris]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        background: 'transparent',
      }}
    />
  );
}