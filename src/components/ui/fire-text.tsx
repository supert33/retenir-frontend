'use client';
import React, { useEffect, useState } from 'react';

const scrambleChars = '!<>-_\\\\/[]{}—=+*^?#_';

export function FireText({ text, className }: { text: string; className?: string }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 1);
    return () => clearTimeout(t);
  }, []);

  if (!mounted) {
    return <span className={className} dangerouslySetInnerHTML={{ __html: text.replace(/\n/g, '<br/>') }} />;
  }

  // Split text by lines, then map each char to a scrambled element
  const lines = text.split('\n');

  return (
    <div className={className}>
      {lines.map((line, lineIndex) => (
        <React.Fragment key={lineIndex}>
          <div style={{ display: 'inline-block' }}>
            {line.split('').map((char, charIndex) => {
              if (char === ' ') return <span key={charIndex} style={{ width: '0.4em', display: 'inline-block' }}> </span>;
              
              // Random delay between 0 and 0.5s for scrambling effect
              const delay = Math.random() * 0.4;
              
              return (
                <ScrambleChar key={charIndex} char={char} delay={delay} />
              );
            })}
          </div>
          {lineIndex < lines.length - 1 && <br />}
        </React.Fragment>
      ))}
    </div>
  );
}

function ScrambleChar({ char, delay }: { char: string; delay: number }) {
  const [displayChar, setDisplayChar] = useState('');
  
  useEffect(() => {
    let interval: NodeJS.Timeout;
    const timeout = setTimeout(() => {
      let ticks = 0;
      interval = setInterval(() => {
        setDisplayChar(scrambleChars[Math.floor(Math.random() * scrambleChars.length)]);
        ticks++;
        if (ticks > 8) {
          clearInterval(interval);
          setDisplayChar(char);
        }
      }, 50);
    }, delay * 1000);
    
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    }
  }, [char, delay]);

  return (
    <span 
      className="fire-char"
      style={{ animationDelay: `${delay}s` }}
    >
      {displayChar || char}
    </span>
  );
}
