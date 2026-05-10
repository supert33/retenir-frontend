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
  colorLight: string;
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
      colorLight: "#E8F8F0",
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
      color: "#F59E0B",
      colorLight: "#FFF8E1",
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
        "Chat with your notes: ask questions, get cited answers",
      ],
    },
    {
      id: "student",
      name: "Student",
      price: "$28",
      credits: "5000 credits / month",
      color: "#7C5CFC",
      colorLight: "#F0EDFF",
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
      color: "#1a1a1a",
      colorLight: "#F0F0F0",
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
      <div style={{ position: 'relative', width: '100%', maxWidth: 'var(--max-width)', margin: '0 auto' }}>
        <div
          id="pricing-carousel"
          data-lenis-prevent
          style={{
            display: 'flex',
            flexWrap: 'nowrap',
            overflowX: 'auto',
            gap: 'var(--space-4)',
            width: '100%',
            paddingBottom: 'var(--space-3)',
            scrollSnapType: 'x mandatory',
            scrollBehavior: 'smooth',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {plans.map((plan) => (
            <div
              key={plan.id}
              onClick={() => setSelectedPlan(plan)}
              style={{
                flex: '0 0 auto',
                width: 'min(85vw, 260px)',
                scrollSnapAlign: 'center',
                position: 'relative',
                background: '#fff',
                border: '1.5px solid rgba(0, 0, 0, 0.06)',
                borderRadius: '16px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                cursor: 'pointer',
                transition: 'transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.borderColor = `${plan.color}44`;
                e.currentTarget.style.boxShadow = `0 12px 40px rgba(0,0,0,0.08)`;
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.borderColor = 'rgba(0,0,0,0.06)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {plan.badge && (
                <div style={{
                  position: 'absolute',
                  top: 'var(--space-3)',
                  right: 'var(--space-3)',
                  background: plan.colorLight,
                  color: plan.color,
                  fontFamily: 'var(--font-ui)',
                  fontSize: '9px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '4px',
                  letterSpacing: '0.08em',
                  zIndex: 10,
                }}>
                  {plan.badge}
                </div>
              )}

              <div style={{
                padding: 'var(--space-6) var(--space-5)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-3)',
                position: 'relative',
                zIndex: 3,
              }}>

                {/* Color accent strip */}
                <div style={{
                  width: '100%',
                  height: '4px',
                  borderRadius: '2px',
                  background: plan.color,
                  marginBottom: 'var(--space-2)',
                }} />

                {/* Plan name + price */}
                <div style={{ textAlign: 'center' }}>
                  <div style={{
                    fontFamily: 'var(--font-ui)',
                    fontSize: 'var(--text-size-xs)',
                    textTransform: 'uppercase',
                    color: '#aaa',
                    marginBottom: 'var(--space-2)',
                    letterSpacing: '0.15em',
                    fontWeight: 600,
                  }}>{plan.name}</div>
                  <h2 style={{
                    fontFamily: 'var(--font-brand)',
                    fontSize: 'var(--text-size-4xl)',
                    fontWeight: 700,
                    lineHeight: 1,
                    color: plan.id === 'core' ? '#22C55E' : '#1a1a1a',
                  }}>
                    {plan.price}
                    {plan.strike && <span style={{
                      fontSize: 'var(--text-size-md)',
                      color: '#ccc',
                      textDecoration: 'line-through',
                      marginLeft: '6px',
                    }}>{plan.strike}</span>}
                  </h2>
                  <p style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 'var(--text-size-sm)',
                    color: '#999',
                    marginTop: 'var(--space-2)',
                  }}>
                    {plan.credits}
                  </p>
                </div>

                {/* Stats row */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: 'var(--space-3) 0',
                  borderTop: '1px solid rgba(0, 0, 0, 0.06)',
                  borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
                }}>
                  {plan.stats.map((stat, i) => (
                    <div key={i} style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      width: '33%',
                    }}>
                      <div style={{
                        fontFamily: 'var(--font-brand)',
                        fontSize: 'var(--text-size-xl)',
                        fontWeight: 700,
                        color: plan.color,
                      }}>{stat.value}</div>
                      <div style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '8px',
                        color: '#aaa',
                        textTransform: 'uppercase',
                        textAlign: 'center',
                        marginTop: '2px',
                        letterSpacing: '0.05em',
                      }}>{stat.type}</div>
                    </div>
                  ))}
                </div>

                {/* Tap hint */}
                <div style={{
                  textAlign: 'center',
                  fontFamily: 'var(--font-ui)',
                  fontSize: '10px',
                  color: '#ccc',
                  letterSpacing: '0.1em',
                  marginTop: 'var(--space-1)',
                }}>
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
              background: 'rgba(0, 0, 0, 0.4)',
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
                background: '#fff',
                border: `1.5px solid ${selectedPlan.color}33`,
                borderRadius: '20px',
                padding: 'var(--space-10) var(--space-8)',
                color: '#1a1a1a',
                boxShadow: '0 24px 64px rgba(0,0,0,0.15)',
              }}
            >
              {/* X close button */}
              <button
                onClick={() => setSelectedPlan(null)}
                style={{
                  position: 'absolute',
                  top: 'var(--space-4)',
                  right: 'var(--space-4)',
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  border: '1px solid rgba(0,0,0,0.08)',
                  background: 'rgba(0,0,0,0.02)',
                  color: '#888',
                  fontSize: '18px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.2s',
                  fontFamily: 'sans-serif',
                }}
                onMouseOver={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.06)'}
                onMouseOut={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.02)'}
              >
                ✕
              </button>

              {/* Plan header */}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
                <span style={{
                  fontFamily: 'var(--font-ui)',
                  fontSize: 'var(--text-size-xs)',
                  textTransform: 'uppercase',
                  color: selectedPlan.color,
                  letterSpacing: '0.15em',
                  fontWeight: 700,
                }}>
                  {selectedPlan.name}
                </span>
                {selectedPlan.badge && (
                  <span style={{
                    fontFamily: 'var(--font-ui)',
                    fontSize: '9px',
                    color: selectedPlan.color,
                    background: selectedPlan.colorLight,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    letterSpacing: '0.08em',
                    fontWeight: 700,
                  }}>
                    {selectedPlan.badge}
                  </span>
                )}
              </div>

              {/* Price */}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
                <span style={{
                  fontFamily: 'var(--font-brand)',
                  fontSize: 'var(--text-size-5xl)',
                  fontWeight: 700,
                  color: selectedPlan.id === 'core' ? '#22C55E' : '#1a1a1a',
                }}>
                  {selectedPlan.price}
                </span>
                {selectedPlan.strike && (
                  <span style={{
                    fontFamily: 'var(--font-brand)',
                    fontSize: 'var(--text-size-xl)',
                    color: '#ccc',
                    textDecoration: 'line-through',
                  }}>
                    {selectedPlan.strike}
                  </span>
                )}
              </div>
              <p style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-size-sm)',
                color: '#999',
                marginBottom: 'var(--space-8)',
              }}>
                {selectedPlan.credits}
              </p>

              {/* Divider */}
              <div style={{ width: '40px', height: '3px', background: selectedPlan.color, marginBottom: 'var(--space-6)', borderRadius: '2px' }} />

              {/* Title */}
              <div style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-size-2xl)',
                fontWeight: 700,
                marginBottom: 'var(--space-5)',
                letterSpacing: '-0.02em',
              }}>
                {selectedPlan.detailTitle}
              </div>

              {/* Bullet points */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', marginBottom: 'var(--space-8)' }}>
                {selectedPlan.detailPoints.map((point, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.08, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-start' }}
                  >
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: selectedPlan.color, flexShrink: 0, marginTop: '7px' }} />
                    <p style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 'var(--text-size-md)',
                      color: '#555',
                      lineHeight: 1.6,
                    }}>
                      {point}
                    </p>
                  </motion.div>
                ))}
              </div>

              {/* Stats row */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: 'var(--space-4) 0',
                borderTop: '1px solid rgba(0,0,0,0.06)',
                borderBottom: '1px solid rgba(0,0,0,0.06)',
              }}>
                {selectedPlan.stats.map((stat, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '33%' }}>
                    <div style={{
                      fontFamily: 'var(--font-brand)',
                      fontSize: 'var(--text-size-2xl)',
                      fontWeight: 700,
                      color: selectedPlan.color,
                    }}>{stat.value}</div>
                    <div style={{
                      fontFamily: 'var(--font-ui)',
                      fontSize: '10px',
                      color: '#aaa',
                      textTransform: 'uppercase',
                      textAlign: 'center',
                      marginTop: 'var(--space-1)',
                      letterSpacing: '0.05em',
                    }}>{stat.type}</div>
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
