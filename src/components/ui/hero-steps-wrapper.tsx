'use client';
import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

export function HeroStepsWrapper({
  hero,
  steps
}: {
  hero: React.ReactNode;
  steps: { num: string; label: string; title: string; desc: string; tag: string }[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  // We have 1 hero + N steps
  const totalPanels = steps.length + 1;
  
  // Create an animated path that draws as scroll progresses
  const pathLength = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div ref={containerRef} style={{ position: 'relative', height: `${totalPanels * 100}vh`, width: '100%', background: '#000' }}>
      <div style={{ position: 'sticky', top: 0, height: '100vh', width: '100%', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        
        {/* Animated SVG Path connecting the flow */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0 }} viewBox="0 0 100 100" preserveAspectRatio="none">
          <motion.path 
            d="M 50,0 Q 80,25 50,50 T 50,100"
            fill="none" 
            stroke="rgba(124,92,252,0.15)"
            strokeWidth="0.5"
            vectorEffect="non-scaling-stroke"
          />
          <motion.path 
            d="M 50,0 Q 80,25 50,50 T 50,100"
            fill="none" 
            stroke="#7C5CFC"
            strokeWidth="0.5"
            vectorEffect="non-scaling-stroke"
            style={{ pathLength }}
          />
        </svg>

        {/* Hero Panel (Fades out when scrolling past early phase) */}
        <motion.div 
          style={{ 
            position: 'absolute', inset: 0, 
            opacity: useTransform(scrollYProgress, [0, 0.8 / totalPanels], [1, 0]),
            scale: useTransform(scrollYProgress, [0, 0.8 / totalPanels], [1, 0.95]),
            pointerEvents: useTransform(scrollYProgress, (v) => v > (0.8 / totalPanels) ? 'none' : 'auto') as any,
            zIndex: 10
          }}
        >
          {hero}
        </motion.div>

        {/* Steps Panels */}
        {steps.map((step, i) => {
          // Calculate when this step should be fully opaque
          // Panel 0 is hero, Panel 1 is Step 1, Panel N is step N
          const panelIndex = i + 1;
          const startFadeIn = (panelIndex - 0.5) / totalPanels;
          const fullyVisible = panelIndex / totalPanels;
          const startFadeOut = (panelIndex + 0.5) / totalPanels;
          
          let opacity;
          if (i === steps.length - 1) { // Last step stays visible until end
              opacity = useTransform(scrollYProgress, [startFadeIn, fullyVisible], [0, 1]);
          } else {
              opacity = useTransform(scrollYProgress, [startFadeIn, fullyVisible, startFadeOut], [0, 1, 0]);
          }
          
          const yOffset = useTransform(scrollYProgress, 
            [startFadeIn, fullyVisible, startFadeOut], 
            [40, 0, -40]
          );

          return (
            <motion.div 
              key={i}
              style={{
                position: 'absolute',
                opacity,
                y: i === steps.length - 1 
                  ? useTransform(scrollYProgress, [startFadeIn, fullyVisible], [40, 0])
                  : yOffset,
                pointerEvents: 'none',
                zIndex: 20
              }}
            >
              <div className="neo-max-width" style={{ width: '100vw', padding: '0 20px' }}>
                <div style={{ maxWidth: '600px', margin: '0 auto', background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ background: '#000', padding: '64px 48px', position: 'relative', overflow: 'hidden' }}>
                    <div aria-hidden="true" style={{ position: 'absolute', top: '-20px', right: '12px', fontFamily: "'Space Mono', monospace", fontSize: '180px', fontWeight: 900, color: 'rgba(255,255,255,0.022)', userSelect: 'none', pointerEvents: 'none', lineHeight: 1 }}>
                      {step.num}
                    </div>
                    <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '11px', fontWeight: 700, color: '#7C5CFC', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '24px' }}>
                      {step.label}
                    </div>
                    <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '36px', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '18px' }}>
                      {step.title}
                    </h3>
                    <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '16px', color: 'rgba(255,255,255,0.48)', lineHeight: 1.7, maxWidth: '400px' }}>
                      {step.desc}
                    </p>
                    <div style={{ marginTop: '36px', fontFamily: "'Space Mono', monospace", fontSize: '11px', color: 'rgba(255,255,255,0.28)', border: '1px solid rgba(255,255,255,0.1)', padding: '4px 14px', display: 'inline-block' }}>
                      {step.tag}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}