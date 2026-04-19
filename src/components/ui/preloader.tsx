'use client';
import React, { useState, useEffect, useRef } from 'react';

// Use a dense set with many special characters
const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!<>-_\\\\/[]{}—=+*^?#@%&$|~;:.,////\\\\\\\\||||||||\\\\\\\\////++--=';
const targetWord = 'RETENIR';

export function Preloader() {
  const [complete, setComplete] = useState(false);
  const [hidden, setHidden] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      init();
    };
    window.addEventListener('resize', handleResize);

    const fontSize = 8; // Denser rain
    let columns = Math.floor(width / fontSize);
    let rows = Math.floor(height / fontSize);
    let drops: number[] = [];
    
    // Create an offscreen canvas to map the text pixels
    let textMask: boolean[][] = [];
    let outlineMask: boolean[][] = [];

    const init = () => {
      columns = Math.floor(width / fontSize);
      rows = Math.floor(height / fontSize);
      // Create multiple drops per column for extreme density
      drops = Array(columns * 4).fill(0).map(() => Math.random() * -200);
      
      const offscreen = document.createElement('canvas');
      offscreen.width = width;
      offscreen.height = height;
      const oCtx = offscreen.getContext('2d', { willReadFrequently: true });
      if (!oCtx) return;

      oCtx.fillStyle = 'black';
      oCtx.fillRect(0, 0, width, height);
      oCtx.fillStyle = 'white';
      oCtx.textAlign = 'center';
      oCtx.textBaseline = 'middle';
      oCtx.font = `bold clamp(60px, 15vw, 200px) "Courier New", Courier, monospace`;
      oCtx.letterSpacing = '10px';
      oCtx.fillText(targetWord, width / 2, height / 2);

      const imgData = oCtx.getImageData(0, 0, width, height).data;
      
      textMask = Array(columns).fill(0).map(() => Array(rows).fill(false));
      outlineMask = Array(columns).fill(0).map(() => Array(rows).fill(false));
      
      for (let i = 0; i < columns; i++) {
        for (let j = 0; j < rows; j++) {
          const x = i * fontSize + fontSize / 2;
          const y = j * fontSize + fontSize / 2;
          if (x < width && y < height) {
            const pixelIndex = (Math.floor(y) * width + Math.floor(x)) * 4;
            // Check if the pixel is white (part of the text)
            if (imgData[pixelIndex] > 128) {
              textMask[i][j] = true;
            }
          }
        }
      }

      for (let i = 0; i < columns; i++) {
        for (let j = 0; j < rows; j++) {
          if (textMask[i][j]) {
            let isEdge = false;
            for (let di = -1; di <= 1; di++) {
              for (let dj = -1; dj <= 1; dj++) {
                if (di === 0 && dj === 0) continue;
                const ni = i + di;
                const nj = j + dj;
                if (ni < 0 || ni >= columns || nj < 0 || nj >= rows || !textMask[ni][nj]) {
                  isEdge = true;
                }
              }
            }
            if (isEdge) {
              outlineMask[i][j] = true;
            }
          }
        }
      }
    };

    init();

    let animationId: number;
    let isDrawing = true;
    const startTime = Date.now();
    const duration = 3500; // 3.5 seconds to complete

    // Array to hold the frozen characters that form the word
    const frozenChars = Array(columns).fill(0).map(() => Array(rows).fill(''));

    const draw = () => {
      if (!isDrawing) return;
      animationId = requestAnimationFrame(draw);

      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Fade out background heavily to show very short trails, keeping character count to ~2.5k visually
      ctx.fillStyle = `rgba(0, 0, 0, ${0.6 + progress * 0.3})`;
      ctx.fillRect(0, 0, width, height);

      ctx.font = `bold ${fontSize}px monospace`;
      
      for (let i = 0; i < drops.length; i++) {
        const col = i % columns;
        const row = Math.floor(drops[i]);
        
        // Random falling char
        const char = chars[Math.floor(Math.random() * chars.length)];
        
        if (row >= 0 && row < rows) {
          // If this space is part of the text mask, let's freeze it over time
          // The probability of freezing increases with progress
          if (textMask[col] && textMask[col][row] && Math.random() < progress * 1.5) {
             if (!frozenChars[col][row]) {
               if (outlineMask[col] && outlineMask[col][row]) {
                 const borderChars = ['|', '\\', '/', '[', ']', '_'];
                 frozenChars[col][row] = borderChars[Math.floor(Math.random() * borderChars.length)];
               } else {
                 frozenChars[col][row] = chars[Math.floor(Math.random() * chars.length)];
               }
             }
          } else {
             // Just draw regular trail
             ctx.fillStyle = '#444'; 
             ctx.fillText(char, col * fontSize, drops[i] * fontSize);
             
             // Draw the bright head of the drop
             ctx.fillStyle = '#fff';
             ctx.fillText(char, col * fontSize, Math.floor(drops[i]) * fontSize);
          }
        }

        // Move drop (much faster)
        drops[i] += 1.5 + (i % 3) * 0.5; // varying speeds per drop
        
        // Reset drop
        if (drops[i] * fontSize > height && Math.random() > 0.90) {
          drops[i] = Math.random() * -20;
        }
      }

      // Draw all frozen characters to form the word
      ctx.fillStyle = '#fff';
      const borderChars = ['|', '\\', '/', '[', ']', '_'];
      for (let c = 0; c < columns; c++) {
        for (let r = 0; r < rows; r++) {
          if (frozenChars[c][r]) {
            // Randomly glimmer some letters
            ctx.fillStyle = Math.random() > 0.98 ? '#888' : '#fff';
            // Also occasionally swap the char to make the word look alive
            if (Math.random() > 0.99) {
                if (outlineMask[c] && outlineMask[c][r]) {
                    frozenChars[c][r] = borderChars[Math.floor(Math.random() * borderChars.length)];
                } else {
                    frozenChars[c][r] = chars[Math.floor(Math.random() * chars.length)];
                }
            }
            
            if (outlineMask[c] && outlineMask[c][r]) {
              ctx.font = `900 ${fontSize}px monospace`;
            } else {
              ctx.font = `bold ${fontSize}px monospace`;
            }
            
            ctx.fillText(frozenChars[c][r], c * fontSize, r * fontSize);
          }
        }
      }

      if (elapsed >= duration + 1000) {
        setComplete(true);
        setTimeout(() => setHidden(true), 1500); // Wait 1.5s to let the 1.2s grow transition finish entirely
        isDrawing = false;
        cancelAnimationFrame(animationId);
      }
    };
    
    animationId = requestAnimationFrame(draw);

    return () => {
      isDrawing = false;
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  if (hidden) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 99999, background: '#000',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      transition: 'opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1), transform 1.2s cubic-bezier(0.4, 0, 0.2, 1)', 
      opacity: complete ? 0 : 1, 
      transform: complete ? 'scale(1.5)' : 'scale(1)',
      pointerEvents: complete ? 'none' : 'auto',
      overflow: 'hidden'
    }}>
      <canvas 
        ref={canvasRef} 
        style={{ 
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', 
          opacity: complete ? 0 : 1,
          transition: 'opacity 0.8s ease'
        }} 
      />
    </div>
  );
}
