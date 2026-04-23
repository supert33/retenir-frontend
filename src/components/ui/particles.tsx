'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useMousePosition } from '@/hooks/use-mouse-position';

interface ParticlesProps {
  className?: string;
  quantity?: number;
  staticity?: number;
  ease?: number;
  size?: number;
  refresh?: boolean;
  color?: string;
  vx?: number;
  vy?: number;
}

export function Particles({
  className = '',
  quantity = 100,
  staticity = 50,
  ease = 50,
  size = 0.4,
  refresh = false,
  color = '#6D28D9',
  vx = 0,
  vy = 0,
}: ParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const context = useRef<CanvasRenderingContext2D | null>(null);
  const circles = useRef<any[]>([]);
  const mousePosition = useMousePosition();
  const mouse = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const canvasSize = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio : 1;

  useEffect(() => {
    if (canvasRef.current && canvasContainerRef.current) {
      context.current = canvasRef.current.getContext('2d');
      resizeCanvas();
      drawParticles();
    }
  }, [canvasRef, canvasContainerRef]);

  useEffect(() => {
    if (canvasRef.current) resizeCanvas();
  }, [refresh]);

  useEffect(() => {
    mouse.current.x = mousePosition.x;
    mouse.current.y = mousePosition.y;
  }, [mousePosition]);

  const resizeCanvas = () => {
    if (canvasContainerRef.current && canvasRef.current && context.current) {
      circles.current.length = 0;
      canvasSize.current.w = canvasContainerRef.current.offsetWidth;
      canvasSize.current.h = canvasContainerRef.current.offsetHeight;
      canvasRef.current.width = canvasSize.current.w * dpr;
      canvasRef.current.height = canvasSize.current.h * dpr;
      canvasRef.current.style.width = `${canvasSize.current.w}px`;
      canvasRef.current.style.height = `${canvasSize.current.h}px`;
      context.current.scale(dpr, dpr);
      createParticles();
    }
  };

  const createParticles = () => {
    for (let i = 0; i < quantity; i++) {
      circles.current.push(circleParams());
    }
  };

  const circleParams = () => {
    const x = Math.floor(Math.random() * canvasSize.current.w);
    const y = Math.floor(Math.random() * canvasSize.current.h);
    const translateX = 0;
    const translateY = 0;
    const pSize = Math.floor(Math.random() * 2) + size;
    const alpha = 0;
    const targetAlpha = parseFloat((Math.random() * 0.4 + 0.1).toFixed(1));
    const dx = (Math.random() - 0.5) * 0.1;
    const dy = (Math.random() - 0.5) * 0.1;
    const velocityX = vx + dx;
    const velocityY = vy + dy;

    return { x, y, translateX, translateY, size: pSize, alpha, targetAlpha, velocityX, velocityY };
  };

  const drawCircle = (circle: any, update = false) => {
    if (context.current) {
      const { x, y, translateX, translateY, size, alpha } = circle;
      context.current.translate(translateX, translateY);
      context.current.beginPath();
      context.current.arc(x, y, size, 0, 2 * Math.PI);
      context.current.fillStyle = transformColor(color, alpha);
      context.current.fill();
      context.current.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!update) {
        circles.current.push(circle);
      }
    }
  };

  const clearContext = () => {
    if (context.current) {
      context.current.clearRect(0, 0, canvasSize.current.w, canvasSize.current.h);
    }
  };

  const drawParticles = () => {
    clearContext();
    const update = () => {
      clearContext();
      circles.current.forEach((circle, i) => {
        circle.alpha += (circle.targetAlpha - circle.alpha) * 0.02;
        circle.x += circle.velocityX;
        circle.y += circle.velocityY;

        // Interaction with mouse
        if (mouse.current.x && mouse.current.y) {
          const dx = mouse.current.x - circle.x;
          const dy = mouse.current.y - circle.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < staticity) {
            circle.translateX += (dx / distance) * (staticity - distance) * 0.02;
            circle.translateY += (dy / distance) * (staticity - distance) * 0.02;
          } else {
            circle.translateX += (0 - circle.translateX) * (1 / ease);
            circle.translateY += (0 - circle.translateY) * (1 / ease);
          }
        }

        // Reset if out of bounds
        if (
          circle.x < -circle.size ||
          circle.x > canvasSize.current.w + circle.size ||
          circle.y < -circle.size ||
          circle.y > canvasSize.current.h + circle.size
        ) {
          circles.current[i] = circleParams();
        }

        drawCircle(circle, true);
      });
      requestAnimationFrame(update);
    };
    update();
  };

  const transformColor = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  return (
    <div className={`pointer-events-none ${className}`} ref={canvasContainerRef} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
