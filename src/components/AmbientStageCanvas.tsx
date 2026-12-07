import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  isStar: boolean;
}

interface SmokeWisp {
  side: 'left' | 'right';
  baseY: number;
  offsetX: number;
  width: number;
  height: number;
  phase: number;
  speed: number;
  opacity: number;
}

interface AmbientStageCanvasProps {
  isLive: boolean;
}

export const AmbientStageCanvas: React.FC<AmbientStageCanvasProps> = ({ isLive }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!isLive) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;

    const particles: Particle[] = [];
    const wisps: SmokeWisp[] = [];

    const initEntities = () => {
      particles.length = 0;
      wisps.length = 0;

      const particleCount = Math.min(85, Math.max(36, Math.floor((width * height) / 19000)));
      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.14,
          vy: -0.12 - Math.random() * 0.28,
          size: 0.9 + Math.random() * 2.2,
          alpha: 0.25 + Math.random() * 0.65,
          phase: Math.random() * Math.PI * 2,
          speed: 0.012 + Math.random() * 0.025,
          isStar: Math.random() < 0.28,
        });
      }

      const wispCount = 10;
      for (let i = 0; i < wispCount; i++) {
        wisps.push({
          side: i % 2 === 0 ? 'left' : 'right',
          baseY: (i / wispCount) * height * 1.1,
          offsetX: Math.random() * 80,
          width: 140 + Math.random() * 140,
          height: 220 + Math.random() * 180,
          phase: Math.random() * Math.PI * 2,
          speed: 0.004 + Math.random() * 0.004,
          opacity: 0.05 + Math.random() * 0.045,
        });
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initEntities();
    };

    const drawFourPointStar = (x: number, y: number, r: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = `rgba(255, 248, 196, ${alpha})`;
      ctx.beginPath();
      const inner = r * 0.26;
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const radius = i % 2 === 0 ? r * 1.65 : inner;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawSmokePlume = (wisp: SmokeWisp, t: number) => {
      const driftX = Math.sin(t * wisp.speed + wisp.phase) * 28;
      const driftY = Math.cos(t * wisp.speed * 0.8 + wisp.phase) * 32;
      const anchorX =
        wisp.side === 'left'
          ? wisp.offsetX + driftX
          : width - wisp.offsetX - driftX;
      const anchorY =
        ((wisp.baseY - t * 0.14 + height * 1.4) % (height * 1.4)) -
        height * 0.2 +
        driftY;

      const grad = ctx.createRadialGradient(
        anchorX,
        anchorY,
        12,
        anchorX,
        anchorY,
        wisp.width
      );
      grad.addColorStop(0, `rgba(245, 184, 0, ${wisp.opacity})`);
      grad.addColorStop(0.45, `rgba(212, 175, 55, ${wisp.opacity * 0.45})`);
      grad.addColorStop(1, 'rgba(13, 43, 34, 0)');

      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.rotate(Math.sin(t * 0.002 + wisp.phase) * 0.28);
      ctx.scale(1, wisp.height / wisp.width);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, wisp.width, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    let tick = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < wisps.length; i++) {
        drawSmokePlume(wisps[i], tick);
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReducedMotion) {
          p.x += p.vx + Math.sin(tick * 0.01 + p.phase) * 0.12;
          p.y += p.vy;
          p.phase += p.speed;

          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }

        const twinkle = 0.45 + 0.55 * Math.sin(p.phase);
        const finalAlpha = p.alpha * twinkle;

        if (p.isStar) {
          drawFourPointStar(p.x, p.y, p.size * 1.45, finalAlpha);
        } else {
          ctx.fillStyle = `rgba(245, 184, 0, ${finalAlpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        tick += 1;
        animationFrameId = window.requestAnimationFrame(render);
      }
    };

    resize();
    render();
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isLive]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-700 ${
        isLive ? 'opacity-90' : 'opacity-0'
      }`}
    />
  );
};
