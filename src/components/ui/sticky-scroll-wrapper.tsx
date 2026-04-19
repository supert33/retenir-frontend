'use client';
import React, { useRef, useEffect, useCallback } from 'react';

export function StickyScrollWrapper({ children }: { children: React.ReactNode }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelsRef = useRef<(HTMLDivElement | null)[]>([]);
  const prevIndexRef = useRef(0);
  const rafRef = useRef<number>(0);

  const childCount = React.Children.count(children);

  const handleScroll = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      
      const scrollTop = window.scrollY;
      const rect = wrapper.getBoundingClientRect();
      const wrapperTop = scrollTop + rect.top;
      const wrapperHeight = rect.height;
      const viewportHeight = window.innerHeight;

      const scrolled = scrollTop - wrapperTop;
      const totalScroll = Math.max(wrapperHeight - viewportHeight, 1);
      const progress = Math.min(Math.max(scrolled / totalScroll, 0), 1);

      const panelIndex = Math.floor(progress * childCount);
      const clampedIndex = Math.min(panelIndex, childCount - 1);

      // Only update DOM if panel changed
      if (clampedIndex !== prevIndexRef.current || scrollTop === 0) {
        prevIndexRef.current = clampedIndex;

        panelsRef.current.forEach((panel, i) => {
          if (!panel) return;
          if (i === clampedIndex) {
            panel.style.opacity = '1';
            panel.style.transform = 'translateY(0) scale(1)';
            panel.style.pointerEvents = 'auto';
          } else if (i < clampedIndex) {
            panel.style.opacity = '0';
            panel.style.transform = 'translateY(-40px) scale(0.97)';
            panel.style.pointerEvents = 'none';
          } else {
            panel.style.opacity = '0';
            panel.style.transform = 'translateY(40px) scale(0.97)';
            panel.style.pointerEvents = 'none';
          }
        });
      }
    });
  }, [childCount]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    
    const t1 = setTimeout(handleScroll, 100);
    const t2 = setTimeout(handleScroll, 500);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(rafRef.current);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [handleScroll]);

  return (
    <div ref={wrapperRef} className="sticky-section-wrapper" style={{ height: `${childCount * 100}vh`, position: 'relative' }}>
      <div className="sticky-section-inner" style={{ position: 'sticky', top: 0, height: '100vh', width: '100%', overflow: 'hidden' }}>
        {React.Children.toArray(children).map((child, i) => (
          <div 
            key={i} 
            className="sticky-panel" 
            ref={(el) => { panelsRef.current[i] = el; }}
            style={{ 
              position: 'absolute', 
              inset: 0, 
              opacity: i === 0 ? 1 : 0, 
              transform: i === 0 ? 'translateY(0) scale(1)' : 'translateY(40px) scale(0.97)',
              transition: 'opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1), transform 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
              display: 'flex', 
              flexDirection: 'column',
              width: '100%', 
              height: '100%',
              willChange: 'opacity, transform',
            }}
          >
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}
