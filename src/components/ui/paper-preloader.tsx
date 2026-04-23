'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Instrument_Serif } from 'next/font/google';

const instrumentSerif = Instrument_Serif({
  weight: '400',
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-instrument'
});

export const PaperPreloader = ({ onComplete }: { onComplete: () => void }) => {
  const [phase, setPhase] = useState<'enter' | 'show' | 'zoom' | 'done'>('enter');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // If we've already done the preloader this session, skip entirely
    if (sessionStorage.getItem('retenir_visited')) {
      setPhase('done');
      onComplete();
      return;
    }
    
    sessionStorage.setItem('retenir_visited', 'true');
    
    const t1 = setTimeout(() => setPhase('show'), 800);
    const t2 = setTimeout(() => setPhase('zoom'), 2800);
    const t3 = setTimeout(() => {
      setPhase('done');
      onComplete();
    }, 3800);
    
    return () => [t1, t2, t3].forEach(clearTimeout);
  }, [onComplete]);

  if (phase === 'done' || !mounted) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#FAFAFA]"
        exit={{ opacity: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <motion.div
          animate={{
            scale: phase === 'zoom' ? 25 : phase === 'enter' ? 0.95 : 1,
            opacity: phase === 'zoom' ? 0 : 1,
            y: phase === 'enter' ? 20 : 0,
            filter: phase === 'zoom' ? 'blur(4px)' : 'blur(0px)',
          }}
          transition={{
            duration: phase === 'zoom' ? 1.0 : 1.2,
            ease: phase === 'zoom' ? [0.6, 0, 0.1, 1] : [0.16, 1, 0.3, 1],
          }}
          className="relative flex items-center justify-center"
        >
          {/* Main Paper Outline */}
          <div className="relative h-[250px] w-[200px] md:h-[400px] md:w-[320px] rounded-sm bg-white shadow-[0_30px_100px_rgba(109,40,217,0.15)] ring-1 ring-[#E5E7EB]">
            {/* Lined paper details */}
            <div className="absolute inset-x-0 inset-y-0 opacity-50"
                 style={{ backgroundImage: 'linear-gradient(#e5e7eb 1px, transparent 1px)', backgroundSize: '100% 28px', backgroundPosition: '0 28px' }} />
            <div className="absolute left-8 top-0 bottom-0 w-px bg-red-400/50" />
            
            {/* Content box */}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-6">
              <div className="relative overflow-hidden">
                <motion.h1 
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: phase === 'show' || phase === 'zoom' ? 0 : 50, opacity: phase === 'enter' ? 0 : 1 }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                  className={`text-5xl md:text-7xl text-[#111827] tracking-tight ${instrumentSerif.className}`}
                  style={{ lineHeight: 1 }}
                >
                  Retenir
                </motion.h1>
              </div>

              {/* Loader Line */}
              <div className="overflow-hidden h-[2px] rounded-full w-12 bg-[#E5E7EB]">
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: phase === 'zoom' ? '100%' : phase === 'show' ? '0%' : '-100%' }}
                  transition={{ duration: 1.5, ease: 'easeInOut', delay: 0.5 }}
                  className="h-full w-full bg-[#6D28D9]"
                />
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
