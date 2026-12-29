import React, { useEffect, useRef } from 'react';

export function ParticleField3D() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let mouseX = 0;
    let mouseY = 0;

    const count = 90;
    const focalLength = 420;
    const particles = Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * width * 1.4,
      y: (Math.random() - 0.5) * height * 1.4,
      z: Math.random() * focalLength * 2,
      vz: 0.6 + Math.random() * 0.9,
      color: Math.random() > 0.5 ? '#8B5CF6' : '#06B6D4',
    }));

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / width - 0.5) * 60;
      mouseY = (e.clientY / height - 0.5) * 60;
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('mousemove', onMouseMove);

    let rafId: number;
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const projected: Array<{ sx: number; sy: number; r: number; color: string; alpha: number }> = [];

      for (const p of particles) {
        p.z -= p.vz;
        if (p.z <= 1) {
          p.z = focalLength * 2;
          p.x = (Math.random() - 0.5) * width * 1.4;
          p.y = (Math.random() - 0.5) * height * 1.4;
        }
        const scale = focalLength / p.z;
        const sx = width / 2 + (p.x - mouseX * 2) * scale;
        const sy = height / 2 + (p.y - mouseY * 2) * scale;
        const r = Math.max(0.8, 2.4 * scale);
        const alpha = Math.min(0.85, Math.max(0.1, 1 - p.z / (focalLength * 2)));

        if (sx >= -50 && sx <= width + 50 && sy >= -50 && sy <= height + 50) {
          projected.push({ sx, sy, r, color: p.color, alpha });
        }
      }

      // Draw subtle 3D mesh connections
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        ctx.beginPath();
        ctx.arc(a.sx, a.sy, a.r, 0, Math.PI * 2);
        ctx.fillStyle = a.color;
        ctx.globalAlpha = a.alpha;
        ctx.fill();

        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 115) {
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.strokeStyle = a.color;
            ctx.globalAlpha = (1 - dist / 115) * 0.16;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-0 opacity-75" aria-hidden="true" />;
}
