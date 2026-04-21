import { useRef, useEffect, useCallback } from 'react';
import type { EngineState } from '@/hooks/useGameEngine';
import type { LevelConfig } from '@/types/game';
import { GAME_DURATION } from '@/types/game';

interface GameCanvasProps {
 engineState: EngineState | null;
 level: LevelConfig;
}

export default function GameCanvas({ engineState, level }: GameCanvasProps) {
 const canvasRef = useRef<HTMLCanvasElement>(null);
 const containerRef = useRef<HTMLDivElement>(null);

 const draw = useCallback(() => {
 const canvas = canvasRef.current;
 const container = containerRef.current;
 if (!canvas || !container || !engineState) return;

 const ctx = canvas.getContext('2d');
 if (!ctx) return;

 const size = level.size;
 const dpr = window.devicePixelRatio || 1;
 
 // Fit canvas to container while maintaining aspect ratio
 const rect = container.getBoundingClientRect();
 const scale = Math.min(rect.width / size, rect.height / size);
 const displaySize = Math.floor(size * scale);
 
 canvas.style.width = displaySize + 'px';
 canvas.style.height = displaySize + 'px';
 canvas.width = displaySize * dpr;
 canvas.height = displaySize * dpr;
 
 ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
 ctx.clearRect(0, 0, displaySize, displaySize);
 
 const s = displaySize / size; // scale factor

 // Draw grid
 ctx.strokeStyle = '#1A2639';
 ctx.lineWidth = 1;
 const gridSize = size / 20;
 for (let x = 0; x <= size; x += gridSize) {
 ctx.beginPath();
 ctx.moveTo(x * s, 0);
 ctx.lineTo(x * s, displaySize);
 ctx.stroke();
 }
 for (let y = 0; y <= size; y += gridSize) {
 ctx.beginPath();
 ctx.moveTo(0, y * s);
 ctx.lineTo(displaySize, y * s);
 ctx.stroke();
 }

 // Draw border
 ctx.strokeStyle = '#00F0FF';
 ctx.lineWidth = 2;
 ctx.strokeRect(0, 0, displaySize, displaySize);

 // Draw obstacles
 for (const obs of level.obstacles) {
 if (obs.type === 'laser') {
 ctx.fillStyle = 'rgba(255, 0, 60, 0.3)';
 ctx.fillRect(obs.x * s, obs.y * s, obs.width * s, obs.height * s);
 ctx.strokeStyle = '#FF003C';
 ctx.lineWidth = 2;
 ctx.setLineDash([8, 4]);
 ctx.strokeRect(obs.x * s, obs.y * s, obs.width * s, obs.height * s);
 ctx.setLineDash([]);
 // Pulsing effect
 const pulse = Math.sin(Date.now() / 200) * 0.2 + 0.5;
 ctx.fillStyle = `rgba(255, 0, 60, ${pulse})`;
 ctx.fillRect(obs.x * s, obs.y * s, obs.width * s, obs.height * s);
 } else {
 ctx.fillStyle = '#131B26';
 ctx.fillRect(obs.x * s, obs.y * s, obs.width * s, obs.height * s);
 ctx.strokeStyle = '#00F0FF';
 ctx.lineWidth = 1.5;
 ctx.strokeRect(obs.x * s, obs.y * s, obs.width * s, obs.height * s);
 }
 }

 // Draw bullets
 for (const b of engineState.bullets) {
 // Trail
 if (b.trail.length > 1) {
 for (let i = 0; i < b.trail.length - 1; i++) {
 const alpha = (i / b.trail.length) * 0.5;
 ctx.beginPath();
 ctx.moveTo(b.trail[i].x * s, b.trail[i].y * s);
 ctx.lineTo(b.trail[i + 1].x * s, b.trail[i + 1].y * s);
 ctx.strokeStyle = b.owner === 1 ? `rgba(0, 140, 255, ${alpha})` : `rgba(255, 106, 0, ${alpha})`;
 ctx.lineWidth = 2;
 ctx.stroke();
 }
 }
 
 // Bullet
 ctx.beginPath();
 ctx.arc(b.pos.x * s, b.pos.y * s, b.radius * s, 0, Math.PI * 2);
 ctx.fillStyle = '#FFFFFF';
 ctx.shadowColor = b.owner === 1 ? '#008CFF' : '#FF6A00';
 ctx.shadowBlur = 8;
 ctx.fill();
 ctx.shadowBlur = 0;
 }

 // Draw particles
 for (const p of engineState.particles) {
 const alpha = Math.max(0, p.life / p.maxLife);
 ctx.globalAlpha = alpha;
 ctx.fillStyle = p.color;
 ctx.fillRect(
 (p.pos.x - p.size / 2) * s,
 (p.pos.y - p.size / 2) * s,
 p.size * s,
 p.size * s
 );
 }
 ctx.globalAlpha = 1;

 // Draw players
 drawPlayer(ctx, engineState.player1, s);
 drawPlayer(ctx, engineState.player2, s);

 // Draw countdown overlay
 if (engineState.timeRemaining > GAME_DURATION - 0.5) {
 const count = Math.ceil(engineState.timeRemaining - (GAME_DURATION - 3));
 if (count > 0 && count <= 3) {
 ctx.fillStyle = `rgba(0, 240, 255, ${0.7 + Math.sin(Date.now() / 100) * 0.3})`;
 ctx.font = `bold ${Math.floor(displaySize * 0.2)}px "Courier New", monospace`;
 ctx.textAlign = 'center';
 ctx.textBaseline = 'middle';
 ctx.fillText(String(count), displaySize / 2, displaySize / 2);
 }
 }
 }, [engineState, level]);

 useEffect(() => {
 let animId: number;
 const loop = () => {
 draw();
 animId = requestAnimationFrame(loop);
 };
 loop();
 return () => cancelAnimationFrame(animId);
 }, [draw]);

 // Handle resize
 useEffect(() => {
 const handleResize = () => draw();
 window.addEventListener('resize', handleResize);
 return () => window.removeEventListener('resize', handleResize);
 }, [draw]);

 return (
 <div ref={containerRef} className="w-full h-full flex items-center justify-center">
 <canvas
 ref={canvasRef}
 style={{ imageRendering: 'crisp-edges' }}
 />
 </div>
 );
}

function drawPlayer(
 ctx: CanvasRenderingContext2D,
 p: EngineState['player1'],
 s: number,
) {
 const { pos, angle, radius, shieldAngle, shieldRadius, color, isHit, thrusterParticles } = p;

 ctx.save();
 ctx.translate(pos.x * s, pos.y * s);

 // Thruster particles
 for (const pt of thrusterParticles) {
 const alpha = Math.max(0, pt.life / pt.maxLife);
 ctx.globalAlpha = alpha;
 ctx.fillStyle = pt.color;
 ctx.fillRect((pt.pos.x - pos.x - pt.size / 2) * s, (pt.pos.y - pos.y - pt.size / 2) * s, pt.size * s, pt.size * s);
 }
 ctx.globalAlpha = 1;

 ctx.rotate((angle * Math.PI) / 180);

 // Shield (back side)
 ctx.beginPath();
 ctx.arc(0, 0, shieldRadius * s, 
 ((180 - shieldAngle / 2) * Math.PI) / 180,
 ((180 + shieldAngle / 2) * Math.PI) / 180
 );
 ctx.strokeStyle = isHit ? '#FF003C' : '#FFFFFF';
 ctx.lineWidth = 3;
 ctx.shadowColor = color;
 ctx.shadowBlur = isHit ? 15 : 8;
 ctx.stroke();
 ctx.shadowBlur = 0;

 // Shield fill (subtle)
 ctx.beginPath();
 ctx.arc(0, 0, shieldRadius * s,
 ((180 - shieldAngle / 2) * Math.PI) / 180,
 ((180 + shieldAngle / 2) * Math.PI) / 180
 );
 ctx.lineTo(0, 0);
 ctx.closePath();
 ctx.fillStyle = isHit ? 'rgba(255, 0, 60, 0.2)' : `${color}20`;
 ctx.fill();

 // Arrow body (triangle)
 ctx.beginPath();
 ctx.moveTo(radius * s, 0);
 ctx.lineTo(-radius * 0.6 * s, -radius * 0.7 * s);
 ctx.lineTo(-radius * 0.3 * s, 0);
 ctx.lineTo(-radius * 0.6 * s, radius * 0.7 * s);
 ctx.closePath();
 
 ctx.fillStyle = isHit ? '#FFFFFF' : color;
 ctx.shadowColor = color;
 ctx.shadowBlur = 10;
 ctx.fill();
 
 ctx.strokeStyle = '#FFFFFF';
 ctx.lineWidth = 2;
 ctx.stroke();
 ctx.shadowBlur = 0;

 // Center dot
 ctx.beginPath();
 ctx.arc(0, 0, 3 * s, 0, Math.PI * 2);
 ctx.fillStyle = '#FFFFFF';
 ctx.fill();

 ctx.restore();
}
