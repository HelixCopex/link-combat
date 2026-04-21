import { useRef, useEffect } from 'react';

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  opacity: number;
}

export default function CyberParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [];
    const COUNT = 150;
    const FOV = 300;

    for (let i = 0; i < COUNT; i++) {
      particles.push({
        x: (Math.random() - 0.5) * w * 2,
        y: (Math.random() - 0.5) * h * 2,
        z: Math.random() * 800 + 200,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        vz: -Math.random() * 2 - 0.5,
        size: Math.random() * 2 + 1,
        opacity: Math.random() * 0.5 + 0.3,
      });
    }

    const gridLines: { y: number; speed: number }[] = [];
    for (let i = 0; i < 20; i++) {
      gridLines.push({ y: (i / 20) * h, speed: 0.5 + Math.random() * 0.5 });
    }

    const draw = () => {
      ctx.fillStyle = '#0A0E14';
      ctx.fillRect(0, 0, w, h);

      // Draw perspective grid floor
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.06)';
      ctx.lineWidth = 1;
      const horizon = h * 0.55;
      for (let i = 0; i < 30; i++) {
        const x = (i / 30) * w;
        ctx.beginPath();
        ctx.moveTo(x, horizon);
        ctx.lineTo((x - w / 2) * 4 + w / 2, h);
        ctx.stroke();
      }
      for (let i = 0; i < 15; i++) {
        const y = horizon + (i / 15) * (h - horizon);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Draw moving horizontal scan lines
      for (const line of gridLines) {
        line.y += line.speed;
        if (line.y > h) line.y = horizon;
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.03)';
        ctx.beginPath();
        ctx.moveTo(0, line.y);
        ctx.lineTo(w, line.y);
        ctx.stroke();
      }

      // Draw particles
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;

        if (p.z < 1) {
          p.z = 800 + Math.random() * 200;
          p.x = (Math.random() - 0.5) * w * 2;
          p.y = (Math.random() - 0.5) * h * 2;
        }

        const scale = FOV / (FOV + p.z);
        const sx = w / 2 + p.x * scale;
        const sy = h / 2 + p.y * scale;
        const sSize = p.size * scale;

        if (sx < -50 || sx > w + 50 || sy < -50 || sy > h + 50) continue;

        const alpha = Math.min(1, (1 - p.z / 1000) * p.opacity);
        ctx.beginPath();
        ctx.arc(sx, sy, sSize, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 240, 255, ${alpha})`;
        ctx.fill();

        // Glow for close particles
        if (scale > 0.8) {
          ctx.beginPath();
          ctx.arc(sx, sy, sSize * 3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(0, 240, 255, ${alpha * 0.15})`;
          ctx.fill();
        }
      }

      // Draw connection lines between close particles
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const p1 = particles[i];
          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dz = p1.z - p2.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (dist < 150) {
            const s1 = FOV / (FOV + p1.z);
            const s2 = FOV / (FOV + p2.z);
            const x1 = w / 2 + p1.x * s1;
            const y1 = h / 2 + p1.y * s1;
            const x2 = w / 2 + p2.x * s2;
            const y2 = h / 2 + p2.y * s2;
            const alpha = (1 - dist / 150) * 0.15;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.strokeStyle = `rgba(0, 240, 255, ${alpha})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full"
      style={{ zIndex: 0 }}
    />
  );
}
