'use client';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Plan {
  id: string;
  name: string;
  price: string;
  strike?: string;
  credits: string;
  color: string;
  badge: string | null;
  stats: { value: string; type: string }[];
  detailTitle: string;
  detailPoints: string[];
}

export function PricingCards() {
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);

  const plans: Plan[] = [
    {
      id: "free",
      name: "Free",
      price: "$0",
      credits: "150 credits / month",
      color: "#22C55E",
      badge: null,
      stats: [
        { value: "150", type: "Credits" },
        { value: "~2h", type: "Live TRNSCPT" },
        { value: "10", type: "Quizzes" },
      ],
      detailTitle: "Perfect for trying out",
      detailPoints: [
        "Test drive live transcription in any lecture",
        "Generate smart Cornell notes from recordings",
        "Create up to 10 adaptive quizzes per month",
        "No credit card — start instantly",
      ],
    },
    {
      id: "core",
      name: "Core",
      price: "$0",
      strike: "$18",
      credits: "1500 credits / month",
      color: "#FFE500",
      badge: "FIRST 10 FREE",
      stats: [
        { value: "1.5K", type: "Credits" },
        { value: "~20h", type: "Live TRNSCPT" },
        { value: "∞", type: "Spaces" },
      ],
      detailTitle: "For the serious student",
      detailPoints: [
        "20+ hours of live lecture transcription",
        "Unlimited study spaces & knowledge graphs",
        "SM-2 spaced repetition — never forget again",
        "RAG chat: ask questions, get cited answers",
      ],
    },
    {
      id: "student",
      name: "Student",
      price: "$28",
      credits: "5000 credits / month",
      color: "#7C5CFC",
      badge: "MOST POPULAR",
      stats: [
        { value: "5000", type: "Credits/mo" },
        { value: "~75h", type: "Live TRNSCPT" },
        { value: "∞", type: "Batch imports" },
      ],
      detailTitle: "Maximum study power",
      detailPoints: [
        "75 hours of lecture capture per month",
        "Batch import PDFs, slides & papers at once",
        "Full knowledge graph across all courses",
        "Priority AI processing — no queue times",
      ],
    },
    {
      id: "unlimited",
      name: "Unlimited",
      price: "$45",
      credits: "No cap",
      color: "#fff",
      badge: null,
      stats: [
        { value: "∞", type: "Uncapped" },
        { value: "∞", type: "Live TRNSCPT" },
        { value: "24/7", type: "Priority" },
      ],
      detailTitle: "Zero limits, zero friction",
      detailPoints: [
        "Completely uncapped — no credit counting",
        "Unlimited real-time transcription hours",
        "24/7 priority support from our team",
        "Early access to every new feature",
      ],
    },
  ];

  return (
    <>
      <style>{`
        #pricing-carousel::-webkit-scrollbar { display: none; }
      `}</style>

      {/* Horizontal carousel */}
      <div style={{ position: 'relative', width: '100%', maxWidth: '1100px', margin: '0 auto' }}>
        <div
          id="pricing-carousel"
          data-lenis-prevent
          style={{
            display: 'flex',
            flexWrap: 'nowrap',
            overflowX: 'auto',
            gap: '14px',
            width: '100%',
            paddingBottom: '12px',
            scrollSnapType: 'x mandatory',
            scrollBehavior: 'smooth',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="tilt-card"
              onClick={() => setSelectedPlan(plan)}
              style={{
                flex: '0 0 auto',
                width: 'min(85vw, 250px)',
                scrollSnapAlign: 'center',
                position: 'relative',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '16px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                cursor: 'pointer',
                transition: 'transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-6px)';
                e.currentTarget.style.borderColor = `${plan.color}44`;
                e.currentTarget.style.boxShadow = `0 12px 40px rgba(0,0,0,0.3)`;
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {plan.badge && (
                <div style={{ position: 'absolute', top: '12px', right: '12px', background: '#000', color: plan.color, border: `1px solid ${plan.color}`, fontFamily: "'Space Mono', monospace", fontSize: '8px', fontWeight: 700, padding: '2px 8px', letterSpacing: '0.1em', zIndex: 10 }}>
                  {plan.badge}
                </div>
              )}

              <div style={{ padding: '20px 18px', display: 'flex', flexDirection: 'column', gap: '12px', color: 'white', position: 'relative', zIndex: 3 }}>

                {/* Grid header */}
                <div style={{ width: '100%', height: '70px', borderRadius: '10px', background: '#0A0A0A', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)', backgroundSize: '16px 16px' }}></div>
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '40px', color: 'rgba(255,255,255,0.04)', fontWeight: 900 }}>{plan.name.substring(0, 2).toUpperCase()}</div>
                  </div>
                </div>

                {/* Plan name + price */}
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '10px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', marginBottom: '6px', letterSpacing: '0.15em' }}>{plan.name}</div>
                  <h2 style={{ fontFamily: "'Space Mono', monospace", fontSize: '34px', fontWeight: 700, lineHeight: 1, color: plan.id === 'core' ? '#22C55E' : '#fff' }}>
                    {plan.price}
                    {plan.strike && <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.25)', textDecoration: 'line-through', marginLeft: '5px' }}>{plan.strike}</span>}
                  </h2>
                  <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '11px', color: 'rgba(255, 255, 255, 0.4)', marginTop: '6px' }}>
                    {plan.credits}
                  </p>
                </div>

                {/* Stats row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderTop: '1px solid rgba(255, 255, 255, 0.08)', borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
                  {plan.stats.map((stat, i) => (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '33%' }}>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '18px', fontWeight: 700, color: plan.color }}>{stat.value}</div>
                      <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '7px', color: 'rgba(255, 255, 255, 0.4)', textTransform: 'uppercase', textAlign: 'center', marginTop: '3px' }}>{stat.type}</div>
                    </div>
                  ))}
                </div>

                {/* Tap hint */}
                <div style={{ textAlign: 'center', fontFamily: "'Space Mono', monospace", fontSize: '9px', color: 'rgba(255,255,255,0.2)', letterSpacing: '0.1em', marginTop: '4px' }}>
                  TAP FOR DETAILS
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ══ MODAL OVERLAY ══ */}
      <AnimatePresence>
        {selectedPlan && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={() => setSelectedPlan(null)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              background: 'rgba(0, 0, 0, 0.7)',
              cursor: 'default',
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'relative',
                width: 'min(90vw, 480px)',
                background: '#0A0A0A',
                border: `1px solid ${selectedPlan.color}33`,
                borderRadius: '20px',
                padding: '40px 32px',
                color: '#fff',
              }}
            >
              {/* X close button */}
              <button
                onClick={() => setSelectedPlan(null)}
                style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  border: '1px solid rgba(255,255,255,0.1)',
                  background: 'rgba(255,255,255,0.05)',
                  color: '#fff',
                  fontSize: '18px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.2s',
                  fontFamily: 'sans-serif',
                }}
                onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.12)'}
                onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
              >
                ✕
              </button>

              {/* Plan header */}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginBottom: '8px' }}>
                <span style={{ fontFamily: "'Space Mono', monospace", fontSize: '11px', textTransform: 'uppercase', color: selectedPlan.color, letterSpacing: '0.15em', fontWeight: 700 }}>
                  {selectedPlan.name}
                </span>
                {selectedPlan.badge && (
                  <span style={{ fontFamily: "'Space Mono', monospace", fontSize: '8px', color: selectedPlan.color, border: `1px solid ${selectedPlan.color}`, padding: '2px 6px', letterSpacing: '0.1em' }}>
                    {selectedPlan.badge}
                  </span>
                )}
              </div>

              {/* Price */}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '6px' }}>
                <span style={{ fontFamily: "'Space Mono', monospace", fontSize: '48px', fontWeight: 700, color: selectedPlan.id === 'core' ? '#22C55E' : '#fff' }}>
                  {selectedPlan.price}
                </span>
                {selectedPlan.strike && (
                  <span style={{ fontFamily: "'Space Mono', monospace", fontSize: '20px', color: 'rgba(255,255,255,0.25)', textDecoration: 'line-through' }}>
                    {selectedPlan.strike}
                  </span>
                )}
              </div>
              <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '13px', color: 'rgba(255,255,255,0.4)', marginBottom: '28px' }}>
                {selectedPlan.credits}
              </p>

              {/* Divider */}
              <div style={{ width: '40px', height: '3px', background: selectedPlan.color, marginBottom: '24px' }}></div>

              {/* Title */}
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '22px', fontWeight: 800, marginBottom: '20px', letterSpacing: '-0.02em' }}>
                {selectedPlan.detailTitle}
              </div>

              {/* Bullet points */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '28px' }}>
                {selectedPlan.detailPoints.map((point, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.08, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}
                  >
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: selectedPlan.color, flexShrink: 0, marginTop: '7px' }}></div>
                    <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '14px', color: 'rgba(255,255,255,0.65)', lineHeight: 1.6 }}>
                      {point}
                    </p>
                  </motion.div>
                ))}
              </div>

              {/* Stats row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 0', borderTop: '1px solid rgba(255,255,255,0.08)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {selectedPlan.stats.map((stat, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '33%' }}>
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '24px', fontWeight: 700, color: selectedPlan.color }}>{stat.value}</div>
                    <div style={{ fontFamily: "'Space Mono', monospace", fontSize: '9px', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', textAlign: 'center', marginTop: '4px', letterSpacing: '0.05em' }}>{stat.type}</div>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
