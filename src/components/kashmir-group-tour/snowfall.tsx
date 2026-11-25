'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

type Flake = { x: number; y: number; r: number; speed: number; drift: number; phase: number; alpha: number };

// Light canvas snowfall. Only animates while on screen, and stays still for reduced motion.
export function Snowfall({
  className,
  density = 1,
  color = '255,255,255',
  outline = false,
  active = true,
}: {
  className?: string;
  density?: number;
  color?: string;
  outline?: boolean;
  active?: boolean;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const activeRef = React.useRef(active);
  activeRef.current = active;

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let flakes: Flake[] = [];
    let w = 0;
    let h = 0;
    let frame = 0;
    let visible = false;
    let last = 0;

    const make = (anywhere: boolean): Flake => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -6,
      r: 0.8 + Math.random() * 2.2,
      speed: 18 + Math.random() * 40,
      drift: 6 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.45 + Math.random() * 0.5,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(140, Math.round(((w * h) / 9000) * density));
      flakes = Array.from({ length: count }, () => make(true));
      draw(0);
    };

    const draw = (dt: number) => {
      ctx.clearRect(0, 0, w, h);
      const on = activeRef.current;
      for (const f of flakes) {
        if (dt) {
          f.y += f.speed * dt;
          f.phase += dt * 0.8;
          if (f.y > h + 6) Object.assign(f, make(false));
        }
        if (!on) continue;
        const x = f.x + Math.sin(f.phase) * f.drift;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color},${f.alpha})`;
        ctx.fill();
        if (outline) {
          ctx.strokeStyle = 'rgba(15,42,32,0.12)';
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    };

    const loop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      draw(dt);
      frame = visible ? requestAnimationFrame(loop) : 0;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !reduced && !frame) {
        last = 0;
        frame = requestAnimationFrame(loop);
      }
    });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
    };
  }, [density, color, outline]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-700', active ? 'opacity-100' : 'opacity-0', className)}
    />
  );
}
