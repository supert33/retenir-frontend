'use client';
import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

export function FullSiteStickyWrapper({
  panels
}: {
  panels: React.ReactNode[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  const totalPanels = panels.length;
  
  // Continuous animated background path 
  // We can make an abstract winding line that "draws" as we scroll through the panels
  const pathLength = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div ref={containerRef} style={{ position: 'relative', height: `${totalPanels * 100}vh`, width: '100%', background: 'transparent' }}>
      <div style={{ position: 'sticky', top: 0, height: '100vh', width: '100%', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        
        {/* Animated SVG Path flowing around */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0 }} viewBox="0 0 100 100" preserveAspectRatio="none">
          <motion.path 
            d="M 50,-10 C 80,20 10,40 50,60 C 90,80 20,95 50,110"
            fill="none" 
            stroke="rgba(124,92,252,0.1)"
            strokeWidth="0.8"
            vectorEffect="non-scaling-stroke"
          />
          <motion.path 
            d="M 50,-10 C 80,20 10,40 50,60 C 90,80 20,95 50,110"
            fill="none" 
            stroke="#7C5CFC"
            strokeWidth="1.5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            style={{ pathLength }}
          />
        </svg>

        {panels.map((panel, i) => {
          // If we have 5 panels, they appear at intervals
          const isFirst = i === 0;
          const isLast = i === totalPanels - 1;
          
          const startFadeIn = Math.max(0, (i - 0.5) / totalPanels);
          const fullyVisible = i / totalPanels;
          const startFadeOut = Math.min(1, (i + 0.5) / totalPanels);
          
          // Opacity controls
          let opacity;
          if (isFirst) {
            opacity = useTransform(scrollYProgress, [0, startFadeOut], [1, 0]);
          } else if (isLast) {
            opacity = useTransform(scrollYProgress, [startFadeIn, fullyVisible], [0, 1]);
          } else {
            opacity = useTransform(scrollYProgress, [startFadeIn, fullyVisible, startFadeOut], [0, 1, 0]);
          }
          
          // Y translation controls
          let yStr;
          if (isFirst) {
            // First panel just fades/scales out without entering from below
            yStr = useTransform(scrollYProgress, [0, startFadeOut], [0, -40]);
          } else if (isLast) {
            // Last panel enters from below and stops
            yStr = useTransform(scrollYProgress, [startFadeIn, fullyVisible], [40, 0]);
          } else {
            // Middle panels enter from below, and exit to top
            yStr = useTransform(scrollYProgress, [startFadeIn, fullyVisible, startFadeOut], [40, 0, -40]);
          }

          // Scale controls (for 3D depth effect)
          let scale;
          if (isFirst) {
            scale = useTransform(scrollYProgress, [0, startFadeOut], [1, 0.95]);
          } else if (isLast) {
            scale = useTransform(scrollYProgress, [startFadeIn, fullyVisible], [0.95, 1]);
          } else {
            scale = useTransform(scrollYProgress, [startFadeIn, fullyVisible, startFadeOut], [0.95, 1, 0.95]);
          }

          // Ensure clicks only register when fully visible
          const pointerEvents = useTransform(scrollYProgress, (v) => {
             // allow a tight window for interactivity
             const vNum = typeof v === 'number' ? v : 0;
             const isVisible = isFirst 
                ? (vNum < startFadeOut * 0.7)
                : isLast 
                  ? (vNum > startFadeIn + (fullyVisible - startFadeIn) * 0.5)
                  : (vNum > startFadeIn + 0.05 && vNum < startFadeOut - 0.05);

             return isVisible ? 'auto' : 'none';
          }) as any;

          return (
            <motion.div 
              key={i}
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity,
                y: yStr,
                scale,
                pointerEvents,
                zIndex: 10 + i
              }}
            >
              {panel}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}