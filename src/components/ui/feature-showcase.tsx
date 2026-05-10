'use client';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, FileText, Brain, Zap, CalendarDays } from 'lucide-react';

/**
 * FeatureShowcase — Interactive feature buttons with highlighter colors.
 * Left side: colored keyword-style buttons, right side: detail pane.
 */

const FEATURES = [
  {
    id: 'capture',
    icon: Mic,
    label: 'Live Lecture Capture',
    color: '#FFE066', // yellow highlighter
    colorLight: '#FFF9DB',
    colorDark: '#8B7500',
    headline: 'Record any lecture. Get instant transcripts.',
    description:
      'Hit record in any lecture hall or Zoom call. Retenir transcribes in real-time with timestamps, speaker detection, and auto-paragraphing. Import PDFs, slides, and papers too.',
    detail: 'WebSocket streaming · Real-time transcription · Speaker diarization',
  },
  {
    id: 'notes',
    icon: FileText,
    label: 'Smart Notes',
    color: '#A8E6CF', // mint highlighter
    colorLight: '#E8F8F0',
    colorDark: '#2D7A54',
    headline: 'Cornell-format notes, automatically.',
    description:
      'Your raw content is transformed into structured Cornell notes — key concepts on the left, detailed notes on the right, summary at the bottom. Not an outline; a genuine study guide.',
    detail: 'Cornell format · Key concept extraction · Auto-summarization',
  },
  {
    id: 'graph',
    icon: Brain,
    label: 'Knowledge Graph',
    color: '#DDA0DD', // plum highlighter
    colorLight: '#F5E6F5',
    colorDark: '#7B3F7B',
    headline: 'See how every idea connects.',
    description:
      'Visualize connections across weeks of lectures. See which concepts bridge different topics, find contradictions in your notes, and understand the thread from first lecture to final exam.',
    detail: 'Force-directed graph · Cross-note linking · Contradiction detection',
  },
  {
    id: 'quiz',
    icon: Zap,
    label: 'Adaptive Quizzes',
    color: '#FFB3BA', // rose highlighter
    colorLight: '#FFF0F2',
    colorDark: '#A0444E',
    headline: 'Spaced repetition that actually works.',
    description:
      "SM-2 algorithm surfaces your weakest topics at exactly the right moment. Fill-in-the-blank, matching, multiple choice, and Bloom's taxonomy levels — all generated from your own notes.",
    detail: "SM-2 algorithm · Bloom's taxonomy · Adaptive difficulty",
  },
  {
    id: 'planner',
    icon: CalendarDays,
    label: 'Study Planner',
    color: '#87CEEB', // sky highlighter
    colorLight: '#E6F4FA',
    colorDark: '#2E6B8A',
    headline: 'Exam-aware scheduling, weighted by weakness.',
    description:
      'Tell Retenir your exam dates and it builds a personalized study plan. Sessions are weighted toward your weakest topics. Export to .ics for your calendar app.',
    detail: 'Exam-aware · Weakness-weighted · .ics export',
  },
];

export function FeatureShowcase() {
  const [activeId, setActiveId] = useState(FEATURES[0].id);
  const active = FEATURES.find((f) => f.id === activeId) || FEATURES[0];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '280px 1fr',
        gap: 'var(--space-8)',
        alignItems: 'start',
        maxWidth: 'var(--max-width)',
        margin: '0 auto',
        width: '100%',
      }}
    >
      {/* Left: Feature buttons */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-3)',
        }}
      >
        {FEATURES.map((feat) => {
          const isActive = feat.id === activeId;
          const Icon = feat.icon;
          return (
            <button
              key={feat.id}
              onClick={() => setActiveId(feat.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
                padding: 'var(--space-3) var(--space-4)',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-size-md)',
                fontWeight: isActive ? 700 : 500,
                background: isActive ? feat.color : 'transparent',
                color: isActive ? feat.colorDark : '#555',
                transition: 'all 0.2s ease',
                boxShadow: isActive
                  ? `0 2px 8px ${feat.color}66`
                  : 'none',
                transform: isActive ? 'scale(1.02)' : 'scale(1)',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = feat.colorLight;
                  e.currentTarget.style.color = feat.colorDark;
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = '#555';
                }
              }}
            >
              <Icon size={20} strokeWidth={1.8} />
              <span>{feat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Right: Detail pane */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          style={{
            padding: 'var(--space-10)',
            borderRadius: '16px',
            background: active.colorLight,
            border: `2px solid ${active.color}`,
            minHeight: '280px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)',
              marginBottom: 'var(--space-4)',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: active.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <active.icon size={22} strokeWidth={1.8} color={active.colorDark} />
            </div>
          </div>

          <h3
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-size-2xl)',
              fontWeight: 700,
              color: '#1a1a1a',
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
              marginBottom: 'var(--space-4)',
            }}
          >
            {active.headline}
          </h3>

          <p
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-size-lg)',
              color: '#444',
              lineHeight: 1.7,
              marginBottom: 'var(--space-6)',
            }}
          >
            {active.description}
          </p>

          <div
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-size-sm)',
              color: active.colorDark,
              padding: 'var(--space-2) var(--space-4)',
              background: `${active.color}44`,
              borderRadius: '20px',
              display: 'inline-block',
              alignSelf: 'flex-start',
              fontWeight: 500,
            }}
          >
            {active.detail}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
