'use client';
import React, { useRef, useEffect, useCallback } from 'react';

export function CursorFollower() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: -100, y: -100 });
  const target = useRef({ x: -100, y: -100 });
  const scale = useRef(1);
  const targetScale = useRef(1);
  const animRef = useRef<number>(0);
  const visibleRef = useRef(false);

  const animate = useCallback(() => {
    // Lerp position
    pos.current.x += (target.current.x - pos.current.x) * 0.12;
    pos.current.y += (target.current.y - pos.current.y) * 0.12;
    scale.current += (targetScale.current - scale.current) * 0.15;

    if (dotRef.current) {
      dotRef.current.style.transform = `translate(${target.current.x - 4}px, ${target.current.y - 4}px)`;
      dotRef.current.style.opacity = visibleRef.current ? '1' : '0';
    }
    if (ringRef.current) {
      ringRef.current.style.transform = `translate(${pos.current.x - 20}px, ${pos.current.y - 20}px) scale(${scale.current})`;
      ringRef.current.style.opacity = visibleRef.current ? '1' : '0';
    }

    animRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    // Hide on touch devices
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const handleMove = (e: MouseEvent) => {
      target.current = { x: e.clientX, y: e.clientY };
      if (!visibleRef.current) visibleRef.current = true;
    };

    const handleEnter = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('button, a, .tilt-card, [role="button"], input, .flip-card')) {
        targetScale.current = 1.8;
      }
    };

    const handleLeave = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('button, a, .tilt-card, [role="button"], input, .flip-card')) {
        targetScale.current = 1;
      }
    };

    const handleOut = () => {
      visibleRef.current = false;
    };
    const handleOver = () => {
      visibleRef.current = true;
    };

    window.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseover', handleEnter, true);
    document.addEventListener('mouseout', handleLeave, true);
    document.documentElement.addEventListener('mouseleave', handleOut);
    document.documentElement.addEventListener('mouseenter', handleOver);

    animRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseover', handleEnter, true);
      document.removeEventListener('mouseout', handleLeave, true);
      document.documentElement.removeEventListener('mouseleave', handleOut);
      document.documentElement.removeEventListener('mouseenter', handleOver);
    };
  }, [animate]);

  // Don't render on touch devices
  if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
    return null;
  }

  return (
    <>
      {/* Inner dot */}
      <div
        ref={dotRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: '#7C5CFC',
          pointerEvents: 'none',
          zIndex: 99998,
          opacity: 0,
          transition: 'opacity 0.3s',
          mixBlendMode: 'difference',
        }}
      />
      {/* Outer ring */}
      <div
        ref={ringRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          border: '1.5px solid rgba(124, 92, 252, 0.5)',
          pointerEvents: 'none',
          zIndex: 99997,
          opacity: 0,
          transition: 'opacity 0.3s',
          boxShadow: '0 0 15px rgba(124, 92, 252, 0.15)',
        }}
      />
    </>
  );
}
