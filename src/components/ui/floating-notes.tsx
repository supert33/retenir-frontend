'use client';

import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, useAnimation } from 'motion/react';

const NOTE_SYMBOLS = ['♪', '♫', '♬', '♩', '𝄞', '𝄢'];

export const FloatingNotes = () => {
  const [mounted, setMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => setMounted(true), []);

  const initialNotes = useMemo(() => {
    if (!mounted) return [];
    return Array.from({ length: 40 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100, // vw
      y: Math.random() * 100, // vh
      rotate: Math.random() * 360,
      scale: 0.5 + Math.random() * 1.5,
      symbol: NOTE_SYMBOLS[Math.floor(Math.random() * NOTE_SYMBOLS.length)],
      baseVelocityX: (Math.random() - 0.5) * 0.5,
      baseVelocityY: -0.5 - Math.random() * 1, // Move upwards
    }));
  }, [mounted]);

  // Using raw DOM manipulation for high performance mouse follow
  useEffect(() => {
    if (!mounted || !containerRef.current) return;
    
    let animationFrameId: number;
    let mouseX = -1000;
    let mouseY = -1000;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Initial state setup
    const notes = Array.from(containerRef.current.children) as HTMLElement[];
    const notesData = initialNotes.map(n => ({
      ...n,
      currentX: (n.x / 100) * window.innerWidth,
      currentY: (n.y / 100) * window.innerHeight,
    }));

    const update = () => {
      notesData.forEach((data, i) => {
        const el = notes[i];
        if (!el) return;

        // Base floating movement
        data.currentX += data.baseVelocityX;
        data.currentY += data.baseVelocityY;

        // Wrap around screen
        if (data.currentY < -50) data.currentY = window.innerHeight + 50;
        if (data.currentX < -50) data.currentX = window.innerWidth + 50;
        if (data.currentX > window.innerWidth + 50) data.currentX = -50;

        // Mouse repulsion
        let dx = data.currentX - mouseX;
        let dy = data.currentY - mouseY;
        let dist = Math.hypot(dx, dy);
        
        let targetX = data.currentX;
        let targetY = data.currentY;

        if (dist < 200 && dist > 0) {
          const force = (200 - dist) / 200;
          targetX += (dx / dist) * force * 100;
          targetY += (dy / dist) * force * 100;
        }

        // Apply transform
        el.style.transform = `translate(${targetX}px, ${targetY}px) rotate(${data.rotate}deg) scale(${data.scale})`;
        
        // Slightly rotate over time
        data.rotate += 0.2;
      });

      animationFrameId = requestAnimationFrame(update);
    };

    update();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, [mounted, initialNotes]);

  if (!mounted) return null;

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden mix-blend-multiply opacity-20"
    >
      {initialNotes.map((n) => (
        <div
          key={n.id}
          className="absolute text-5xl font-serif text-[#6D28D9] transition-transform will-change-transform"
          style={{
            left: 0,
            top: 0,
            transform: `translate(${(n.x / 100) * (typeof window !== 'undefined' ? window.innerWidth : 1000)}px, ${(n.y / 100) * (typeof window !== 'undefined' ? window.innerHeight : 1000)}px) rotate(${n.rotate}deg) scale(${n.scale})`,
          }}
        >
          {n.symbol}
        </div>
      ))}
    </div>
  );
};
