'use client';
import { useEffect, useRef, useState } from 'react';

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

/**
 * Phase 12.42 — Homepage-only ambient background experience.
 *
 * Combines:
 *  1. Multi-layered logo-green (#086634) ambient glow orbs with scroll-responsive parallax.
 *  2. Restrained floating light particles + minimal engineering coordinate accents.
 *  3. Pointer-reactive soft radial light + calm concentric dwell ripples on desktop.
 *  4. Graceful static fallback for `prefers-reduced-motion: reduce` and touch devices.
 *
 * Strictly decorative (`aria-hidden`, `pointer-events-none`) and mounted ONLY on the
 * public homepage (`HomepageClient`).
 */
export function HomepageAmbientLayer() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [motionMode, setMotionMode] = useState<'interactive' | 'touch' | 'reduced'>('interactive');

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia('(pointer: fine)');

    const evaluateMode = () => {
      if (reducedQuery.matches) {
        setMotionMode('reduced');
        return;
      }
      const isTouchOnly =
        !finePointerQuery.matches ||
        (window.innerWidth < 768 && 'ontouchstart' in window);
      setMotionMode(isTouchOnly ? 'touch' : 'interactive');
    };

    evaluateMode();
    reducedQuery.addEventListener('change', evaluateMode);
    finePointerQuery.addEventListener('change', evaluateMode);
    window.addEventListener('resize', evaluateMode, { passive: true });

    return () => {
      reducedQuery.removeEventListener('change', evaluateMode);
      finePointerQuery.removeEventListener('change', evaluateMode);
      window.removeEventListener('resize', evaluateMode);
    };
  }, []);

  // Scroll-responsive CSS variable update (zero React re-renders)
  useEffect(() => {
    if (motionMode === 'reduced') {
      const host = rootRef.current?.parentElement;
      if (host) host.style.setProperty('--hp-scroll-y', '0px');
      return;
    }

    let rafId = 0;
    let scheduled = false;

    const updateScroll = () => {
      scheduled = false;
      const host = rootRef.current?.parentElement;
      if (!host) return;
      const clamped = Math.min(window.scrollY, 2400);
      host.style.setProperty('--hp-scroll-y', `${clamped}px`);
    };

    const onScroll = () => {
      if (scheduled) return;
      scheduled = true;
      rafId = requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [motionMode]);

  // Pointer-reactive minimal wave + subtle floating particles on desktop
  useEffect(() => {
    if (motionMode !== 'interactive') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = Array.from({ length: 22 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      r: Math.random() * 1.4 + 0.7,
      alpha: Math.random() * 0.2 + 0.08,
    }));

    const ripples: Ripple[] = [];
    const pointer = { x: -999, y: -999, targetX: -999, targetY: -999, active: false };
    let lastMoveAt = 0;
    let lastDwellRippleAt = 0;

    const spawnRipple = (x: number, y: number, maxRadius = 64, alpha = 0.26) => {
      if (ripples.length >= 5) ripples.shift();
      ripples.push({ x, y, radius: 8, maxRadius, alpha });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const now = performance.now();
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
      if (!pointer.active) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
      }
      lastMoveAt = now;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });
    window.addEventListener('resize', resize, { passive: true });

    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.classList.contains('dark');
      const rgb = isDark ? '16, 185, 129' : '8, 102, 52';

      // Smooth pointer interpolation
      if (pointer.active) {
        pointer.x += (pointer.targetX - pointer.x) * 0.14;
        pointer.y += (pointer.targetY - pointer.y) * 0.14;

        // Soft ambient green light field following pointer
        const grad = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 240);
        grad.addColorStop(0, `rgba(${rgb}, ${isDark ? 0.11 : 0.085})`);
        grad.addColorStop(0.45, `rgba(${rgb}, ${isDark ? 0.045 : 0.035})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 240, 0, Math.PI * 2);
        ctx.fill();

        // Dwell wave: when pointer rests in one place, emit calm minimal concentric ripples
        if (now - lastMoveAt > 340 && now - lastDwellRippleAt > 920) {
          spawnRipple(pointer.x, pointer.y, 68, isDark ? 0.3 : 0.24);
          lastDwellRippleAt = now;
        }
      }

      // Draw & update concentric minimal ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 0.72;
        const progress = rp.radius / rp.maxRadius;
        const currentAlpha = rp.alpha * (1 - progress) * (1 - progress);

        if (rp.radius >= rp.maxRadius || currentAlpha <= 0.005) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rgb}, ${currentAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Delicate inner harmonic ring
        if (rp.radius > 16) {
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.radius * 0.58, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${rgb}, ${(currentAlpha * 0.45).toFixed(3)})`;
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
      }

      // Draw subtle floating light particles
      for (const p of particles) {
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 18000 && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const push = ((135 - dist) / 135) * 0.012;
            p.vx += (dx / dist) * push;
            p.vy += (dy / dist) * push;
          }
        }
        p.vx *= 0.992;
        p.vy *= 0.992;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;
        if (p.y < -12) p.y = height + 12;
        if (p.y > height + 12) p.y = -12;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${p.alpha})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('resize', resize);
    };
  }, [motionMode]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-testid="homepage-ambient-layer"
      data-motion-mode={motionMode}
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden select-none"
    >
      {/* Multi-layer logo-green ambient glow orbs with scroll parallax */}
      <div
        className="hp-ambient-orb-1 absolute -top-28 start-[-8%] h-[480px] w-[480px] rounded-full sm:h-[620px] sm:w-[620px]"
      />
      <div
        className="hp-ambient-orb-2 absolute top-[28%] end-[-10%] h-[420px] w-[420px] rounded-full sm:h-[560px] sm:w-[560px]"
      />
      <div
        className="hp-ambient-orb-3 absolute bottom-[-10%] start-[18%] h-[380px] w-[380px] rounded-full sm:h-[500px] sm:w-[500px]"
      />

      {/* Restrained engineering hairline accents */}
      <div className="absolute inset-x-0 top-24 hidden h-px bg-gradient-to-r from-transparent via-[#086634]/12 to-transparent md:block dark:via-emerald-400/15" />

      {/* Interactive pointer-reactive wave & particle canvas (desktop fine-pointer only) */}
      {motionMode === 'interactive' && (
        <canvas
          ref={canvasRef}
          data-testid="homepage-ambient-canvas"
          className="absolute inset-0 h-full w-full"
        />
      )}
    </div>
  );
}
