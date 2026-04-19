'use client';
import React from 'react';
import { motion } from 'framer-motion';
import { FireText } from './fire-text';

export function HeroSection() {
  return (
    <section style={{ position: 'relative', minHeight: '100vh', width: '100%', background: 'transparent', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 20px' }}>
        
        {/* Subtle radial glow behind headline */}
        <motion.div 
          animate={{ 
            scale: [1, 1.08, 0.96, 1],
            opacity: [0.15, 0.2, 0.12, 0.15],
          }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          style={{ 
            position: 'absolute', 
            width: '50vw', height: '50vw', 
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(124, 92, 252, 0.2) 0%, transparent 70%)',
            filter: 'blur(80px)',
            pointerEvents: 'none',
          }} 
        />

        {/* Fire text headline */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          style={{ zIndex: 2, textAlign: 'center' }}
        >
          <h1 style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: 'clamp(48px, 8vw, 100px)',
            fontWeight: 800,
            letterSpacing: '-0.045em',
            lineHeight: 0.95,
            marginBottom: '32px'
          }}>
            <FireText text={"Study smarter.\nRemember everything."} />
          </h1>
        </motion.div>

        {/* Description paragraph */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5, duration: 1, ease: [0.16, 1, 0.3, 1] }}
          style={{ 
            maxWidth: '480px',
            zIndex: 3,
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: '16px',
            color: 'rgba(255,255,255,0.45)',
            textAlign: 'center',
            lineHeight: 1.7,
            marginTop: '12px',
          }}
        >
          Raw knowledge extraction. We strip away the noise so you can immediately grasp the structure of your notes.
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 1 }}
          style={{
            position: 'absolute',
            bottom: '40px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '9px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.2)' }}>
            Scroll
          </div>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            style={{ width: '1px', height: '24px', background: 'linear-gradient(to bottom, rgba(124,92,252,0.4), transparent)' }}
          />
        </motion.div>
      </div>
    </section>
  );
}
