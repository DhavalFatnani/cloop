"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { getReducedData } from "@/lib/capability";

type LoopParticlesProps = {
  active: boolean;
  className?: string;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  hue: number;
};

export function LoopParticles({ active, className }: LoopParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!active || reduceMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    let raf = 0;
    const particles: Particle[] = [];
    const dpr = Math.min(window.devicePixelRatio ?? 1, 2);
    const canvasEl = canvas;
    const context = ctx;

    function resize() {
      const parent = canvasEl.parentElement;
      if (!parent) return;
      canvasEl.width = parent.clientWidth * dpr;
      canvasEl.height = parent.clientHeight * dpr;
      canvasEl.style.width = `${parent.clientWidth}px`;
      canvasEl.style.height = `${parent.clientHeight}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    const cx = () => (canvasEl.parentElement?.clientWidth ?? 0) / 2;
    const cy = () => (canvasEl.parentElement?.clientHeight ?? 0) / 2;

    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.4;
      particles.push({
        x: cx(),
        y: cy(),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        hue: 160 + Math.random() * 40,
      });
    }

    function tick() {
      const w = canvasEl.parentElement?.clientWidth ?? 0;
      const h = canvasEl.parentElement?.clientHeight ?? 0;
      context.clearRect(0, 0, w, h);

      let alive = 0;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.life -= 0.012;

        if (p.life <= 0) continue;
        alive++;

        context.beginPath();
        context.arc(p.x, p.y, 2.2 * p.life, 0, Math.PI * 2);
        context.fillStyle = `oklch(0.72 0.12 ${p.hue} / ${p.life * 0.65})`;
        context.fill();
      }

      frame++;
      if (alive > 0 && frame < 120) {
        raf = requestAnimationFrame(tick);
      }
    }

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [active, reduceMotion]);

  if (reduceMotion || getReducedData()) return null;

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden
    />
  );
}
