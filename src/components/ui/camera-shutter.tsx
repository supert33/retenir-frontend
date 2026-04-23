'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export const CameraShutter = ({ onComplete }: { onComplete?: () => void }) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Wait a brief moment for the "notes storm" to be visible, then open the shutter
    const timer = setTimeout(() => {
      setIsOpen(true);
      setTimeout(() => {
        onComplete?.();
      }, 1000); // Give time for animation to finish
    }, 1200);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {!isOpen && (
        <motion.div
          className="fixed inset-0 z-50 pointer-events-none flex"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.1, delay: 0.8 }}
        >
          {/* Top Half */}
          <motion.div
            className="absolute top-0 left-0 right-0 h-1/2 bg-[#111827] z-50"
            initial={{ y: 0 }}
            animate={{ y: '-100%' }}
            transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1], delay: 0.2 }}
          />
          {/* Bottom Half */}
          <motion.div
            className="absolute bottom-0 left-0 right-0 h-1/2 bg-[#111827] z-50"
            initial={{ y: 0 }}
            animate={{ y: '100%' }}
            transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1], delay: 0.2 }}
          />
          
          {/* Iris effect in the center that expands quickly before curtains open */}
          <motion.div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[2px] h-[2px] rounded-full bg-white z-50 mix-blend-difference"
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: [0, 50, 1000], opacity: [1, 1, 0] }}
            transition={{ duration: 0.8, ease: "easeIn" }}
          />

          {/* Central Logo flash */}
          <motion.div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 text-white font-serif text-5xl md:text-7xl tracking-tighter"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: [0, 1, 0], scale: [0.8, 1, 1.2] }}
            transition={{ duration: 0.8 }}
          >
            Retenir
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
