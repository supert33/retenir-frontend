'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { motion } from 'motion/react';

interface LinedPaperProps {
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

export const LinedPaper = ({ className = '', style = {}, children }: LinedPaperProps) => (
  <div
    className={`relative bg-white overflow-hidden ${className}`}
    style={{
      border: '1px solid #e5e7eb',
      backgroundImage: 'linear-gradient(#e5e7eb 1px, transparent 1px)',
      backgroundSize: '100% 28px',
      backgroundPosition: '0 28px',
      borderRadius: 4,
      ...style,
    }}
  >
    <div style={{ position: 'absolute', left: 28, top: 0, bottom: 0, width: 1, background: 'rgba(252,165,165,0.5)' }} />
    {children}
  </div>
);

export const CleanFloatingPapers = () => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const papers = useMemo(() => {
    if (!mounted) return [];
    return Array.from({ length: 12 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100, // percentage vw
      y: Math.random() * 100, // percentage vh
      rotate: Math.random() * 360,
      scale: 0.3 + Math.random() * 0.4,
      duration: 10 + Math.random() * 10,
      delay: Math.random() * -10,
    }));
  }, [mounted]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.06] overflow-hidden">
      {papers.map((p) => (
        <motion.div
          key={p.id}
          className="absolute"
          style={{
            left: `${p.x}vw`,
            top: `${p.y}vh`,
            width: 200,
            height: 280,
            scale: p.scale,
          }}
          animate={{
            y: [-20, 20, -20],
            rotate: [p.rotate - 3, p.rotate + 3, p.rotate - 3],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <LinedPaper className="w-full h-full shadow-sm" />
        </motion.div>
      ))}
    </div>
  );
};

export default CleanFloatingPapers;
