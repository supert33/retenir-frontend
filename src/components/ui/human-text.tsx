'use client';
import React, { useMemo } from 'react';

/**
 * HumanText — adds subtle, organic font-size micro-variations
 * to individual characters every 2-3 sentences.
 * Creates a "not-AI-perfect" feel.
 */
export function HumanText({
  children,
  className,
  style,
}: {
  children: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const rendered = useMemo(() => {
    if (!children) return null;

    // Split into sentences (rough heuristic)
    const sentences = children.split(/(?<=[.!?])\s+/);
    const result: React.ReactNode[] = [];

    let sentencesSinceLastVariation = 0;

    sentences.forEach((sentence, sIdx) => {
      sentencesSinceLastVariation++;

      // Every 2-3 sentences, pick a random character to vary
      const shouldVary =
        sentencesSinceLastVariation >= 2 &&
        (sentencesSinceLastVariation >= 3 || Math.random() > 0.5);

      if (shouldVary && sentence.length > 4) {
        sentencesSinceLastVariation = 0;

        // Pick a random position (not first/last char, not spaces)
        const candidates = [];
        for (let i = 1; i < sentence.length - 1; i++) {
          if (sentence[i] !== ' ' && sentence[i] !== '.' && sentence[i] !== ',') {
            candidates.push(i);
          }
        }

        if (candidates.length > 0) {
          const varIdx = candidates[Math.floor(Math.random() * candidates.length)];
          // Random variation between -2px and +2px, biased small
          const variation = (Math.random() * 2 - 1) * (Math.random() > 0.6 ? 2 : 0.8);

          const before = sentence.slice(0, varIdx);
          const char = sentence[varIdx];
          const after = sentence.slice(varIdx + 1);

          result.push(
            <React.Fragment key={`s${sIdx}`}>
              {sIdx > 0 ? ' ' : ''}
              {before}
              <span
                style={{
                  fontSize: `calc(1em + ${variation.toFixed(2)}px)`,
                  display: 'inline',
                }}
              >
                {char}
              </span>
              {after}
            </React.Fragment>
          );
          return;
        }
      }

      result.push(
        <React.Fragment key={`s${sIdx}`}>
          {sIdx > 0 ? ' ' : ''}
          {sentence}
        </React.Fragment>
      );
    });

    return result;
  }, [children]);

  return (
    <span className={className} style={style}>
      {rendered}
    </span>
  );
}
