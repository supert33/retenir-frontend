'use client';
import React, { useEffect, useRef } from 'react';

const GLYPHS = [
  '∫', 'Σ', 'π', 'Δ', '∞', '√', '≈', '∂', 'θ', 'λ', 'α', 'β', 'μ', 'φ', '∇',
  'H₂O', 'CO₂', 'E=mc²', 'F=ma', 'PV=nRT', 'ΔG',
  'R', 'E', 'T', 'N', 'I',
  '✏', '📎', '📐', '🔬', '⚗', '📖', '💡', '📝'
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

// Jos Stam's Stable Fluids algorithm optimized for 1D typed arrays
class Fluid {
  width: number;
  height: number;
  size: number;
  density: Float32Array;
  s: Float32Array;
  Vx: Float32Array;
  Vy: Float32Array;
  Vx0: Float32Array;
  Vy0: Float32Array;
  diff: number = 0.0001;
  visc: number = 0.0001;
  dt: number = 0.1;
  fade: number = 0.985; // Matches 'decay' slider, slightly slower for more life
  chars: string = " ·−±=≈×÷∑∫∮∝∞∇∂∆";
  colors: string[];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.size = width * height;
    
    this.density = new Float32Array(this.size);
    this.s = new Float32Array(this.size);
    this.Vx = new Float32Array(this.size);
    this.Vy = new Float32Array(this.size);
    this.Vx0 = new Float32Array(this.size);
    this.Vy0 = new Float32Array(this.size);

    // Precalculate color scale (Hue 290 - Dark purple/pink with variance mapping)
    this.colors = [];
    for (let i = 0; i < this.chars.length; i++) {
        const factor = i / (this.chars.length - 1);
        const hShift = Math.floor((290 + factor * 180) % 360);
        const alpha = Math.max(0.1, factor);
        this.colors.push(`hsla(${hShift}, 50%, 60%, ${alpha})`);
    }
  }

  IX(x: number, y: number) {
    x = Math.max(0, Math.min(Math.floor(x), this.width - 1));
    y = Math.max(0, Math.min(Math.floor(y), this.height - 1));
    return x + y * this.width;
  }

  addDensity(x: number, y: number, amount: number) {
    const idx = this.IX(x, y);
    this.density[idx] += amount;
  }

  addVelocity(x: number, y: number, amountX: number, amountY: number) {
    const index = this.IX(x, y);
    this.Vx[index] += amountX;
    this.Vy[index] += amountY;
  }

  diffuse(b: number, x: Float32Array, x0: Float32Array, diff: number, dt: number) {
    const a = dt * diff * (this.width - 2) * (this.height - 2);
    this.lin_solve(b, x, x0, a, 1 + 4 * a);
  }

  lin_solve(b: number, x: Float32Array, x0: Float32Array, a: number, c: number) {
    const cRecip = 1.0 / c;
    for (let k = 0; k < 4; k++) { // 4 iterations is enough for visual stability, 30 was killing performance
      for (let j = 1; j < this.height - 1; j++) {
        for (let i = 1; i < this.width - 1; i++) {
          x[this.IX(i, j)] =
            (x0[this.IX(i, j)] +
              a *
                (x[this.IX(i + 1, j)] +
                 x[this.IX(i - 1, j)] +
                 x[this.IX(i, j + 1)] +
                 x[this.IX(i, j - 1)])) *
            cRecip;
        }
      }
      this.set_bnd(b, x);
    }
  }

  project(velocX: Float32Array, velocY: Float32Array, p: Float32Array, div: Float32Array) {
    for (let j = 1; j < this.height - 1; j++) {
      for (let i = 1; i < this.width - 1; i++) {
        div[this.IX(i, j)] =
          -0.5 *
          (velocX[this.IX(i + 1, j)] -
           velocX[this.IX(i - 1, j)] +
           velocY[this.IX(i, j + 1)] -
           velocY[this.IX(i, j - 1)]) /
          this.width;
        p[this.IX(i, j)] = 0;
      }
    }
    this.set_bnd(0, div);
    this.set_bnd(0, p);
    this.lin_solve(0, p, div, 1, 4);

    for (let j = 1; j < this.height - 1; j++) {
      for (let i = 1; i < this.width - 1; i++) {
        velocX[this.IX(i, j)] -= 0.5 * (p[this.IX(i + 1, j)] - p[this.IX(i - 1, j)]) * this.width;
        velocY[this.IX(i, j)] -= 0.5 * (p[this.IX(i, j + 1)] - p[this.IX(i, j - 1)]) * this.height;
      }
    }
    this.set_bnd(1, velocX);
    this.set_bnd(2, velocY);
  }

  advect(b: number, d: Float32Array, d0: Float32Array, velocX: Float32Array, velocY: Float32Array, dt: number) {
    let i0, j0, i1, j1;
    let x, y, s0, t0, s1, t1;
    let dt0 = dt * this.width;

    for (let j = 1; j < this.height - 1; j++) {
      for (let i = 1; i < this.width - 1; i++) {
        x = i - dt0 * velocX[this.IX(i, j)];
        y = j - dt0 * velocY[this.IX(i, j)];
        if (x < 0.5) x = 0.5;
        if (x > this.width + 0.5) x = this.width + 0.5;
        i0 = Math.floor(x);
        i1 = i0 + 1;
        if (y < 0.5) y = 0.5;
        if (y > this.height + 0.5) y = this.height + 0.5;
        j0 = Math.floor(y);
        j1 = j0 + 1;
        s1 = x - i0;
        s0 = 1.0 - s1;
        t1 = y - j0;
        t0 = 1.0 - t1;

        d[this.IX(i, j)] =
          s0 * (t0 * d0[this.IX(i0, j0)] + t1 * d0[this.IX(i0, j1)]) +
          s1 * (t0 * d0[this.IX(i1, j0)] + t1 * d0[this.IX(i1, j1)]);
      }
    }
    this.set_bnd(b, d);
  }

  set_bnd(b: number, x: Float32Array) {
    for (let i = 1; i < this.width - 1; i++) {
      x[this.IX(i, 0)] = b === 2 ? -x[this.IX(i, 1)] : x[this.IX(i, 1)];
      x[this.IX(i, this.height - 1)] = b === 2 ? -x[this.IX(i, this.height - 2)] : x[this.IX(i, this.height - 2)];
    }
    for (let j = 1; j < this.height - 1; j++) {
      x[this.IX(0, j)] = b === 1 ? -x[this.IX(1, j)] : x[this.IX(1, j)];
      x[this.IX(this.width - 1, j)] = b === 1 ? -x[this.IX(this.width - 2, j)] : x[this.IX(this.width - 2, j)];
    }
    x[this.IX(0, 0)] = 0.5 * (x[this.IX(1, 0)] + x[this.IX(0, 1)]);
    x[this.IX(0, this.height - 1)] = 0.5 * (x[this.IX(1, this.height - 1)] + x[this.IX(0, this.height - 2)]);
    x[this.IX(this.width - 1, 0)] = 0.5 * (x[this.IX(this.width - 2, 0)] + x[this.IX(this.width - 1, 1)]);
    x[this.IX(this.width - 1, this.height - 1)] = 0.5 * (x[this.IX(this.width - 2, this.height - 1)] + x[this.IX(this.width - 1, this.height - 2)]);
  }

  step() {
    this.diffuse(1, this.Vx0, this.Vx, this.visc, this.dt);
    this.diffuse(2, this.Vy0, this.Vy, this.visc, this.dt);
    
    this.project(this.Vx0, this.Vy0, this.Vx, this.Vy);
    
    this.advect(1, this.Vx, this.Vx0, this.Vx0, this.Vy0, this.dt);
    this.advect(2, this.Vy, this.Vy0, this.Vx0, this.Vy0, this.dt);
    
    this.project(this.Vx, this.Vy, this.Vx0, this.Vy0);
    
    this.diffuse(0, this.s, this.density, this.diff, this.dt);
    this.advect(0, this.density, this.s, this.Vx, this.Vy, this.dt);

    // Fade density out so swishes don't stay forever
    for (let i = 0; i < this.size; i++) {
        this.density[i] *= this.fade;
    }
  }
}

export function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fluidRef = useRef<Fluid | null>(null);
  const mouseRef = useRef({ x: -1000, y: -1000, px: -1000, py: -1000 });
  const debrisRef = useRef<Debris[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Disable alpha blending for 3x performance boost
    const ctx = canvas.getContext('2d', { alpha: false }); 
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;
    const CELL_SIZE = 14; 
    let cols = 0;
    let rows = 0;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.scale(dpr, dpr);
      
      cols = Math.floor(w / CELL_SIZE) + 2;
      rows = Math.floor(h / CELL_SIZE) + 2;
      fluidRef.current = new Fluid(cols, rows);
    };

    window.addEventListener('resize', resize);
    resize();

    // Initialize 3D debris
    debrisRef.current = Array.from({ length: 80 }, () => {
      const glyph = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      const isEmoji = /[\u{1F000}-\u{1FFFF}]|[✏📎📐🔬⚗📖💡📝]/u.test(glyph);
      return {
        x: (Math.random() - 0.5) * w * 1.2,
        y: (Math.random() - 0.5) * h * 1.2,
        z: Math.random() * 2.5 + 0.5,
        vx: (Math.random() - 0.5) * 1.0,
        vy: (Math.random() - 0.5) * 1.0,
        vz: (Math.random() - 0.5) * 0.02,
        glyph,
        rotation: { x: Math.random() * Math.PI, y: Math.random() * Math.PI, z: Math.random() * Math.PI },
        rotSpeed: { x: (Math.random() - 0.5)*0.02, y: (Math.random() - 0.5)*0.02, z: (Math.random() - 0.5)*0.02 },
        size: isEmoji ? 24 + Math.random() * 20 : 18 + Math.random() * 20,
        isEmoji,
      };
    });

    let isMouseMoving = false;
    let mouseTimeout: any;

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.px = mouseRef.current.x;
      mouseRef.current.py = mouseRef.current.y;
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      
      // Calculate real delta on current tick instead of waiting for distance loop
      if (mouseRef.current.px === -1000) {
          mouseRef.current.px = e.clientX;
          mouseRef.current.py = e.clientY;
      }
      
      isMouseMoving = true;
      clearTimeout(mouseTimeout);
      mouseTimeout = setTimeout(() => { isMouseMoving = false; }, 50);
    };

    window.addEventListener('mousemove', handleMouseMove);

    let animationFrame = 0;

    const draw = () => {
      if (document.hidden) {
        animationFrame = requestAnimationFrame(draw);
        return;
      }
      
      const fluid = fluidRef.current;
      if (!fluid) return;

      // Draw pure black background completely opaque (fixes 2D canvas lag)
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, w, h);

      // Inject fluid directly from mouse movement ray
      if (isMouseMoving && mouseRef.current.px !== -1000) {
        const { x, y, px, py } = mouseRef.current;
        const gridX = Math.floor(x / CELL_SIZE);
        const gridY = Math.floor(y / CELL_SIZE);
        
        let dx = x - px;
        let dy = y - py;
        let length = Math.sqrt(dx*dx + dy*dy) || 1;
        
        // Fluid splash radius
        for(let i = -1; i <= 1; i++){
             for(let j = -1; j <= 1; j++){
                 // Only add if within true radius perfectly
                 if(i*i + j*j <= 2) {
                     fluid.addDensity(gridX + i, gridY + j, 60); 
                     fluid.addVelocity(gridX + i, gridY + j, (dx/length) * 6, (dy/length) * 6);
                 }
             }
        }
        // Update previous to current so we don't smear across screen if framerate drops
        mouseRef.current.px = mouseRef.current.x;
        mouseRef.current.py = mouseRef.current.y;
      }

      // 1. Fluid Physics Step (Eulerian Stable Fluids)
      fluid.step();

      // 2. High Performance Text Rendering
      ctx.font = `600 ${CELL_SIZE}px 'Space Mono', monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Skip 99% of fillText operations by ONLY drawing cells with actual fluid density
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const d = fluid.density[fluid.IX(i, j)];
          if (d > 0.5) { // Skip empty cells (massive performance multiplier)
            let norm = Math.min(Math.max(d / 150.0, 0), 1); 
            let charIndex = Math.floor(norm * (fluid.chars.length - 1));
            if (charIndex > 0) {
                ctx.fillStyle = fluid.colors[charIndex];
                // Offset perfectly into grid centers
                ctx.fillText(fluid.chars[charIndex], i * CELL_SIZE + CELL_SIZE/2, j * CELL_SIZE + CELL_SIZE/2);
            }
          }
        }
      }

      // 3. 3D Floating Particles 
      const centerX = w / 2;
      const centerY = h / 2;

      debrisRef.current.sort((a, b) => b.z - a.z);

      debrisRef.current.forEach((d) => {
        d.x += d.vx;
        d.y += d.vy;
        d.z += d.vz;

        if (d.x < -w*0.8) d.x = w*0.8;
        if (d.x > w*0.8) d.x = -w*0.8;
        if (d.y < -h*0.8) d.y = h*0.8;
        if (d.y > h*0.8) d.y = -h*0.8;
        
        if (d.z < 0.5) { d.z = 0.5; d.vz *= -1; }
        if (d.z > 3.0) { d.z = 3.0; d.vz *= -1; }

        const perspective = 1 / d.z;
        let screenX = centerX + d.x * perspective;
        let screenY = centerY + d.y * perspective;

        // Make floating particles swirl into the fluid velocity underneath them!
        const gridX = Math.floor(screenX / CELL_SIZE);
        const gridY = Math.floor(screenY / CELL_SIZE);
        if (gridX >=0 && gridX < cols && gridY >=0 && gridY < rows) {
             const fx = fluid.Vx[fluid.IX(gridX, gridY)];
             const fy = fluid.Vy[fluid.IX(gridX, gridY)];
             screenX += fx * 20; 
             screenY += fy * 20;

             // Emit smooth trails so the simulation feels alive even when idle
             fluid.addDensity(gridX, gridY, 8);
             fluid.addVelocity(gridX, gridY, d.vx * 1.5, d.vy * 1.5);
        }

        d.rotation.x += d.rotSpeed.x;
        d.rotation.y += d.rotSpeed.y;
        d.rotation.z += d.rotSpeed.z;

        const renderSize = d.size * perspective;
        let opacity = Math.max(0.1, 1.2 - d.z / 2.5);
        if (opacity > 0.8) opacity = 0.8;
        if (!d.isEmoji) opacity *= 0.5; 

        ctx.save();
        ctx.translate(screenX, screenY);
        
        const baseSize = d.isEmoji ? 24 : 20;
        const scaleFactor = renderSize / baseSize;
        ctx.scale(scaleFactor, scaleFactor);
        ctx.globalAlpha = opacity;

        const depthLayers = 4;
        const depthStep = 0.5;

        for (let i = depthLayers; i >= 0; i--) {
          ctx.save();
          ctx.translate(Math.sin(d.rotation.y) * i * depthStep, Math.sin(d.rotation.x) * i * depthStep);
          ctx.rotate(d.rotation.z);
          ctx.scale(Math.cos(d.rotation.x), Math.cos(d.rotation.y));
          
          if (d.isEmoji) {
            ctx.font = `24px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            if (i > 0) ctx.filter = 'brightness(0.3)';
            ctx.fillText(d.glyph, 0, 0);
          } else {
            ctx.font = `600 20px 'Space Mono', monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            if (i === 0) {
              ctx.fillStyle = '#ffffff';
            } else {
              ctx.fillStyle = '#666666';
            }
            ctx.fillText(d.glyph, 0, 0);
          }
          ctx.restore();
        }
        ctx.restore();
      });

      animationFrame = requestAnimationFrame(draw);
    };

    animationFrame = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrame);
      clearTimeout(mouseTimeout);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'fixed', inset: 0, zIndex: -1, pointerEvents: 'none' }}
    />
  );
}
