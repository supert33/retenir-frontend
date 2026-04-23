'use client';
import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface Plan {
  id: string;
  name: string;
  price: string;
  strike?: string;
  credits: string;
  color: string;
  badge: string | null;
  features: string[];
}

export function PricingCards() {
  const [hoveredPlan, setHoveredPlan] = useState<string | null>(null);

  const plans: Plan[] = [
    {
      id: "free",
      name: "Free",
      price: "$0",
      credits: "/mo",
      color: "#FAFAFA",
      badge: null,
      features: [
        "Test drive live transcription",
        "Generate smart Cornell notes",
        "Create up to 10 adaptive quizzes",
        "No credit card required"
      ],
    },
    {
      id: "core",
      name: "Core",
      price: "$18",
      credits: "/mo",
      color: "#7C5CFC",
      badge: "MOST POPULAR",
      features: [
        "20+ hours of transcription",
        "Unlimited study spaces",
        "SM-2 spaced repetition",
        "RAG chat across all notes"
      ],
    },
    {
      id: "student",
      name: "Student",
      price: "$28",
      credits: "/mo",
      color: "#FAFAFA",
      badge: null,
      features: [
        "75 hours of lecture capture",
        "Batch import PDFs & papers",
        "Full knowledge graph",
        "Early access to beta features"
      ],
    },
    {
      id: "unlimited",
      name: "Unlimited",
      price: "$45",
      credits: "/mo",
      color: "#FAFAFA",
      badge: null,
      features: [
        "Completely uncapped usage",
        "Unlimited real-time capture",
        "24/7 priority support",
        "Priority AI processing"
      ],
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto w-full perspective-1000">
      {plans.map((plan, i) => {
        const isCore = plan.id === 'core';
        return (
          <motion.div
            key={plan.id}
            initial={{ opacity: 0, y: 60, rotateX: 15 }}
            whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
            viewport={{ once: true, margin: "-10%" }}
            transition={{ duration: 0.6, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
            onMouseEnter={() => setHoveredPlan(plan.id)}
            onMouseLeave={() => setHoveredPlan(null)}
            className="relative transform-gpu transition-transform duration-300 h-full"
            style={{ 
              perspective: 1000,
              transformStyle: 'preserve-3d',
              scale: hoveredPlan === plan.id ? 1.02 : 1,
              zIndex: hoveredPlan === plan.id ? 10 : 1
            }}
          >
            {/* Core Glow Effect */}
            {isCore && (
              <div className="absolute -inset-1 bg-[#7C5CFC] opacity-40 blur-xl rounded-3xl -z-10 animate-pulse mix-blend-screen pointer-events-none" />
            )}

            <div 
              className="relative h-full flex flex-col p-8 lg:p-10 rounded-3xl border transition-colors duration-300 overflow-hidden"
              style={{
                background: isCore ? '#0A0A0A' : '#050505',
                borderColor: isCore ? 'rgba(124, 92, 252, 0.4)' : 'rgba(255, 255, 255, 0.1)',
                boxShadow: isCore ? '0 0 40px rgba(124, 92, 252, 0.1)' : 'none',
              }}
            >
              
              {/* Badge */}
              <div className="h-8 mb-4 flex items-center">
                {plan.badge && (
                  <span className="bg-[#7C5CFC] text-white text-[10px] font-bold tracking-widest uppercase px-3 py-1 rounded-full font-mono">
                    {plan.badge}
                  </span>
                )}
              </div>

              {/* Title & Price */}
              <h3 className="text-2xl font-semibold mb-2" style={{ fontFamily: "'Space Grotesk', sans-serif", color: isCore ? '#fff' : '#A3A3A3' }}>
                {plan.name}
              </h3>
              
              <div className="flex items-baseline gap-2 mb-8 border-b border-white/10 pb-8">
                <span className="text-6xl font-bold tracking-tight text-white" style={{ fontFamily: "'Space Mono', monospace" }}>
                  {plan.price}
                </span>
                <span className="text-lg text-white/40 font-mono">
                  {plan.credits}
                </span>
              </div>

              {/* Features Map */}
              <ul className="space-y-5 mb-10 flex-grow">
                {plan.features.map((feat, idx) => (
                  <li key={idx} className="flex flex-row items-start gap-4">
                    <span 
                      className="mt-1 flex-shrink-0 w-1.5 h-1.5 rounded-full" 
                      style={{ background: isCore ? '#7C5CFC' : '#525252' }}
                    />
                    <span className="text-[15px] font-light leading-relaxed text-[#D4D4D4]">
                      {feat}
                    </span>
                  </li>
                ))}
              </ul>

              {/* CTA Button */}
              <button 
                className="w-full py-4 rounded-xl font-semibold text-[15px] transition-all tracking-wide"
                style={{
                  background: isCore ? '#7C5CFC' : '#171717',
                  color: isCore ? '#FFFFFF' : '#A3A3A3',
                  border: isCore ? 'none' : '1px solid rgba(255,255,255,0.1)',
                }}
              >
                {isCore ? 'Claim offer' : 'Select plan'}
              </button>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
