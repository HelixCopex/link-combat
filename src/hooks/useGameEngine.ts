import { useState, useRef, useCallback, useEffect } from 'react';
import type { PlayerState, Bullet, Particle, GameStats, ControlCommand, LevelConfig, Obstacle } from '@/types/game';
import {
 PLAYER_SPEED, PLAYER_ROT_SPEED, BULLET_SPEED,
 PLAYER_RADIUS, SHIELD_ANGLE, SHIELD_RADIUS, BULLET_RADIUS,
 FIRE_COOLDOWN, GAME_DURATION,
} from '@/types/game';

let bulletIdCounter = 0;

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
 return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function angleDiff(a: number, b: number): number {
 let d = ((a - b + 180) % 360) - 180;
 if (d < -180) d += 360;
 return d;
}

function normalizeAngle(a: number): number {
 a = a % 360;
 if (a < 0) a += 360;
 return a;
}

function createPlayer(id: number, x: number, y: number, angle: number): PlayerState {
 return {
 id,
 pos: { x, y },
 angle,
 hp: 100,
 maxHp: 100,
 radius: PLAYER_RADIUS,
 shieldAngle: SHIELD_ANGLE,
 shieldRadius: SHIELD_RADIUS,
 isFiring: false,
 fireCooldown: 0,
 fireCooldownMax: FIRE_COOLDOWN,
 moveDistance: 0,
 damageDealt: 0,
 shieldBlocks: 0,
 isHit: false,
 hitTimer: 0,
 thrusterParticles: [],
 color: id === 1 ? '#008CFF' : '#FF6A00',
 glowColor: id === 1 ? '#008CFF' : '#FF6A00',
 name: id === 1 ? '蓝方' : '橙方',
 };
}

export interface EngineState {
 player1: PlayerState;
 player2: PlayerState;
 bullets: Bullet[];
 particles: Particle[];
 timeRemaining: number;
 frameCount: number;
 isRunning: boolean;
 stats: GameStats | null;
}

const initialState = (level: LevelConfig): EngineState => {
 const size = level.size;
 return {
 player1: createPlayer(1, size * 0.1, size * 0.1, 45),
 player2: createPlayer(2, size * 0.9, size * 0.9, 225),
 bullets: [],
 particles: [],
 timeRemaining: GAME_DURATION,
 frameCount: 0,
 isRunning: false,
 stats: null,
 };
};

export function useGameEngine() {
 const [state, setState] = useState<EngineState | null>(null);
 const stateRef = useRef<EngineState | null>(null);
 const animFrameRef = useRef<number>(0);
 const lastTimeRef = useRef<number>(0);
 const command1Ref = useRef<ControlCommand>({ mv: 0, rt: 0, fr: 0 });
 const command2Ref = useRef<ControlCommand>({ mv: 0, rt: 0, fr: 0 });
 const levelRef = useRef<LevelConfig | null>(null);
 const onGameEndRef = useRef<((stats: GameStats) => void) | null>(null);

 const updateCommands = useCallback((player: number, cmd: ControlCommand | null) => {
 if (!cmd) return;
 if (player === 1) {
 command1Ref.current = cmd;
 } else {
 command2Ref.current = cmd;
 }
 }, []);

 const init = useCallback((level: LevelConfig) => {
 levelRef.current = level;
 const s = initialState(level);
 stateRef.current = s;
 setState({ ...s });
 bulletIdCounter = 0;
 }, []);

 const start = useCallback(() => {
 if (!stateRef.current) return;
 stateRef.current.isRunning = true;
 lastTimeRef.current = performance.now();
 
 const gameLoop = (now: number) => {
 if (!stateRef.current || !stateRef.current.isRunning) return;
 
 const dt = Math.min((now - lastTimeRef.current) / 16.667, 3); // normalize to ~60fps
 lastTimeRef.current = now;
 
 update(dt, stateRef.current, levelRef.current!, command1Ref.current, command2Ref.current);
 
 // Check game end conditions
 const endStats = checkGameEnd(stateRef.current, levelRef.current!);
 if (endStats) {
 stateRef.current.isRunning = false;
 stateRef.current.stats = endStats;
 setState({ ...stateRef.current });
 if (onGameEndRef.current) {
 onGameEndRef.current(endStats);
 }
 return;
 }
 
 setState({ ...stateRef.current });
 animFrameRef.current = requestAnimationFrame(gameLoop);
 };
 
 animFrameRef.current = requestAnimationFrame(gameLoop);
 }, []);

 const stop = useCallback(() => {
 if (stateRef.current) {
 stateRef.current.isRunning = false;
 }
 if (animFrameRef.current) {
 cancelAnimationFrame(animFrameRef.current);
 }
 }, []);

 const reset = useCallback((level: LevelConfig) => {
 stop();
 init(level);
 }, [stop, init]);

 const setOnGameEnd = useCallback((cb: (stats: GameStats) => void) => {
 onGameEndRef.current = cb;
 }, []);

 // Cleanup
 useEffect(() => {
 return () => {
 if (animFrameRef.current) {
 cancelAnimationFrame(animFrameRef.current);
 }
 };
 }, []);

 return {
 state,
 init,
 start,
 stop,
 reset,
 updateCommands,
 setOnGameEnd,
 };
}

function update(
  dt: number,
  s: EngineState,
  level: LevelConfig,
  cmd1: ControlCommand,
  cmd2: ControlCommand,
) {
  s.frameCount++;
  s.timeRemaining = Math.max(0, s.timeRemaining - dt / 60);

 const size = level.size;

 // Update players
 updatePlayer(s.player1, cmd1, size, dt);
 updatePlayer(s.player2, cmd2, size, dt);

 // Player-player collision
 const d = dist(s.player1.pos, s.player2.pos);
 const minDist = s.player1.radius + s.player2.radius;
 if (d < minDist && d > 0) {
 const overlap = minDist - d;
 const nx = (s.player2.pos.x - s.player1.pos.x) / d;
 const ny = (s.player2.pos.y - s.player1.pos.y) / d;
 s.player1.pos.x -= nx * overlap * 0.5;
 s.player1.pos.y -= ny * overlap * 0.5;
 s.player2.pos.x += nx * overlap * 0.5;
 s.player2.pos.y += ny * overlap * 0.5;
 }

 // Obstacle collision for players
 for (const obs of level.obstacles) {
 resolveObstacleCollision(s.player1, obs, size);
 resolveObstacleCollision(s.player2, obs, size);
 }

 // Keep players in bounds
 s.player1.pos.x = Math.max(s.player1.radius, Math.min(size - s.player1.radius, s.player1.pos.x));
 s.player1.pos.y = Math.max(s.player1.radius, Math.min(size - s.player1.radius, s.player1.pos.y));
 s.player2.pos.x = Math.max(s.player2.radius, Math.min(size - s.player2.radius, s.player2.pos.x));
 s.player2.pos.y = Math.max(s.player2.radius, Math.min(size - s.player2.radius, s.player2.pos.y));

 // Handle firing
 handleFire(s.player1, cmd1, s.bullets, 1);
 handleFire(s.player2, cmd2, s.bullets, 2);

 // Update bullets
 updateBullets(s.bullets, s.particles, level, s.player1, s.player2, dt);

 // Update particles
 updateParticles(s.particles, dt);

 // Update hit timers
 if (s.player1.isHit) {
 s.player1.hitTimer -= dt;
 if (s.player1.hitTimer <= 0) s.player1.isHit = false;
 }
 if (s.player2.isHit) {
 s.player2.hitTimer -= dt;
 if (s.player2.hitTimer <= 0) s.player2.isHit = false;
 }

 // Fire cooldown
 if (s.player1.fireCooldown > 0) s.player1.fireCooldown -= dt;
 if (s.player2.fireCooldown > 0) s.player2.fireCooldown -= dt;
}

function updatePlayer(p: PlayerState, cmd: ControlCommand, _arenaSize: number, dt: number) {
 // Rotation
 if (cmd.rt !== 0) {
 p.angle = normalizeAngle(p.angle + cmd.rt * PLAYER_ROT_SPEED * dt);
 }

 // Movement
 if (cmd.mv !== 0) {
 const rad = (p.angle * Math.PI) / 180;
 const speed = cmd.mv * PLAYER_SPEED * dt;
 p.pos.x += Math.cos(rad) * speed;
 p.pos.y += Math.sin(rad) * speed;
 p.moveDistance += Math.abs(speed);

 // Thruster particles
 if (p.thrusterParticles.length < 20) {
 p.thrusterParticles.push({
 pos: {
 x: p.pos.x - Math.cos(rad) * p.radius,
 y: p.pos.y - Math.sin(rad) * p.radius,
 },
 vel: {
 x: -Math.cos(rad) * (1 + Math.random() * 2) + (Math.random() - 0.5),
 y: -Math.sin(rad) * (1 + Math.random() * 2) + (Math.random() - 0.5),
 },
 life: 1,
 maxLife: 1,
 color: p.color,
 size: 2 + Math.random() * 3,
 });
 }
 }

 // Update thruster particles
 p.thrusterParticles = p.thrusterParticles.filter((pt: Particle) => {
 pt.pos.x += pt.vel.x * dt;
 pt.pos.y += pt.vel.y * dt;
 pt.life -= 0.05 * dt;
 return pt.life > 0;
 });
}

function handleFire(p: PlayerState, cmd: ControlCommand, bullets: Bullet[], owner: number) {
 if (cmd.fr === 1 && p.fireCooldown <= 0) {
 const rad = (p.angle * Math.PI) / 180;
 bullets.push({
 id: bulletIdCounter++,
 pos: { x: p.pos.x + Math.cos(rad) * (p.radius + 5), y: p.pos.y + Math.sin(rad) * (p.radius + 5) },
 vel: { x: Math.cos(rad) * BULLET_SPEED, y: Math.sin(rad) * BULLET_SPEED },
 owner,
 radius: BULLET_RADIUS,
 bounces: 0,
 maxBounces: 1,
 trail: [],
 alive: true,
 });
 p.fireCooldown = p.fireCooldownMax;
 p.isFiring = true;
 setTimeout(() => { p.isFiring = false; }, 100);
 }
}

function updateBullets(
 bullets: Bullet[],
 particles: Particle[],
 level: LevelConfig,
 p1: PlayerState,
 p2: PlayerState,
 dt: number,
) {
 for (const b of bullets) {
 if (!b.alive) continue;

 // Update trail
 b.trail.push({ ...b.pos });
 if (b.trail.length > 8) b.trail.shift();

 // Move
 b.pos.x += b.vel.x * dt;
 b.pos.y += b.vel.y * dt;

 const size = level.size;

 // Wall bounce / destroy
 let hitWall = false;
 if (b.pos.x < b.radius) { b.pos.x = b.radius; b.vel.x *= -1; hitWall = true; }
 if (b.pos.x > size - b.radius) { b.pos.x = size - b.radius; b.vel.x *= -1; hitWall = true; }
 if (b.pos.y < b.radius) { b.pos.y = b.radius; b.vel.y *= -1; hitWall = true; }
 if (b.pos.y > size - b.radius) { b.pos.y = size - b.radius; b.vel.y *= -1; hitWall = true; }

 if (hitWall) {
 if (level.bounceRule === 'destroy') {
 b.alive = false;
 spawnHitParticles(particles, b.pos, '#FF003C', 6);
 continue;
 }
 b.bounces++;
 b.maxBounces = level.maxBounces;
 if (b.bounces > b.maxBounces) {
 b.alive = false;
 spawnHitParticles(particles, b.pos, '#FFFFFF', 4);
 continue;
 }
 }

 // Obstacle collision
 for (const obs of level.obstacles) {
 if (rectCircleCollision(obs.x, obs.y, obs.width, obs.height, b.pos.x, b.pos.y, b.radius)) {
 if (obs.type === 'laser') {
 b.alive = false;
 spawnHitParticles(particles, b.pos, '#FF003C', 8);
 continue;
 }
 // Simple bounce: reverse closest axis
 const cx = obs.x + obs.width / 2;
 const cy = obs.y + obs.height / 2;
 if (Math.abs(b.pos.x - cx) / obs.width > Math.abs(b.pos.y - cy) / obs.height) {
 b.vel.x *= -1;
 } else {
 b.vel.y *= -1;
 }
 b.bounces++;
 if (b.bounces > b.maxBounces) {
 b.alive = false;
 spawnHitParticles(particles, b.pos, '#FFFFFF', 4);
 }
 break;
 }
 }

 if (!b.alive) continue;

 // Player collision
 const targets: PlayerState[] = b.owner === 1 ? [p2] : [p1];
 for (const target of targets) {
 if (dist(b.pos, target.pos) < b.radius + target.radius) {
 // Check if hitting shield
 const angleToBullet = (Math.atan2(b.pos.y - target.pos.y, b.pos.x - target.pos.x) * 180) / Math.PI;
 const shieldCenter = normalizeAngle(target.angle + 180);
 const diff = Math.abs(angleDiff(angleToBullet, shieldCenter));

 if (diff < target.shieldAngle / 2) {
 // Shield hit - deflect
 b.alive = false;
 target.shieldBlocks++;
 // Reflect bullet velocity
 const normalAngle = angleToBullet * Math.PI / 180;
 const dot = b.vel.x * Math.cos(normalAngle) + b.vel.y * Math.sin(normalAngle);
 b.vel.x -= 2 * dot * Math.cos(normalAngle);
 b.vel.y -= 2 * dot * Math.sin(normalAngle);
 spawnShieldParticles(particles, b.pos, target.color);
 } else {
 // Body hit - damage
 b.alive = false;
 target.hp = Math.max(0, target.hp - 10);
 target.isHit = true;
 target.hitTimer = 6;
 const shooter = b.owner === 1 ? p1 : p2;
 shooter.damageDealt += 10;
 spawnDamageParticles(particles, b.pos, '#FF003C');
 }
 break;
 }
 }
 }

 // Remove dead bullets
 const aliveBullets = bullets.filter(b => b.alive);
 bullets.length = 0;
 bullets.push(...aliveBullets);
}

function resolveObstacleCollision(p: PlayerState, obs: Obstacle, _arenaSize: number) {
 if (obs.type === 'laser') {
 // Laser: damage over time
 if (rectCircleCollision(obs.x, obs.y, obs.width, obs.height, p.pos.x, p.pos.y, p.radius)) {
 p.hp = Math.max(0, p.hp - 0.3);
 p.isHit = true;
 p.hitTimer = 2;
 }
 return;
 }

 // Wall: push out
 const closestX = Math.max(obs.x, Math.min(p.pos.x, obs.x + obs.width));
 const closestY = Math.max(obs.y, Math.min(p.pos.y, obs.y + obs.height));
 const dx = p.pos.x - closestX;
 const dy = p.pos.y - closestY;
 const d = Math.sqrt(dx * dx + dy * dy);

 if (d < p.radius && d > 0) {
 const overlap = p.radius - d;
 p.pos.x += (dx / d) * overlap;
 p.pos.y += (dy / d) * overlap;
 }
}

function rectCircleCollision(rx: number, ry: number, rw: number, rh: number, cx: number, cy: number, cr: number): boolean {
 const closestX = Math.max(rx, Math.min(cx, rx + rw));
 const closestY = Math.max(ry, Math.min(cy, ry + rh));
 const dx = cx - closestX;
 const dy = cy - closestY;
 return (dx * dx + dy * dy) < (cr * cr);
}

function spawnHitParticles(particles: Particle[], pos: { x: number; y: number }, color: string, count: number) {
 for (let i = 0; i < count; i++) {
 const angle = Math.random() * Math.PI * 2;
 const speed = 1 + Math.random() * 3;
 particles.push({
 pos: { ...pos },
 vel: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
 life: 1,
 maxLife: 1,
 color,
 size: 1 + Math.random() * 2,
 });
 }
}

function spawnShieldParticles(particles: Particle[], pos: { x: number; y: number }, color: string) {
 for (let i = 0; i < 10; i++) {
 const angle = Math.random() * Math.PI * 2;
 const speed = 2 + Math.random() * 4;
 particles.push({
 pos: { ...pos },
 vel: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
 life: 1,
 maxLife: 1,
 color: '#FFFFFF',
 size: 2,
 });
 }
 for (let i = 0; i < 5; i++) {
 const angle = Math.random() * Math.PI * 2;
 const speed = 1 + Math.random() * 2;
 particles.push({
 pos: { ...pos },
 vel: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
 life: 1,
 maxLife: 1,
 color,
 size: 3,
 });
 }
}

function spawnDamageParticles(particles: Particle[], pos: { x: number; y: number }, color: string) {
 for (let i = 0; i < 15; i++) {
 const angle = Math.random() * Math.PI * 2;
 const speed = 2 + Math.random() * 5;
 particles.push({
 pos: { ...pos },
 vel: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
 life: 1 + Math.random(),
 maxLife: 1 + Math.random(),
 color: Math.random() > 0.5 ? color : '#FF6A00',
 size: 2 + Math.random() * 3,
 });
 }
}

function updateParticles(particles: Particle[], dt: number) {
 for (let i = particles.length - 1; i >= 0; i--) {
 const p = particles[i];
 p.pos.x += p.vel.x * dt;
 p.pos.y += p.vel.y * dt;
 p.vel.x *= 0.98;
 p.vel.y *= 0.98;
 p.life -= 0.03 * dt;
 if (p.life <= 0) {
 particles.splice(i, 1);
 }
 }
}

function checkGameEnd(s: EngineState, _level: LevelConfig): GameStats | null {
 // HP check
 if (s.player1.hp <= 0 || s.player2.hp <= 0) {
 let winner: 0 | 1 | 2 = 0;
 let reason = '';
 if (s.player1.hp <= 0 && s.player2.hp <= 0) {
 winner = 0;
 reason = '双方同时阵亡';
 } else if (s.player1.hp <= 0) {
 winner = 2;
 reason = '橙方击杀对手';
 } else {
 winner = 1;
 reason = '蓝方击杀对手';
 }
 return {
 player1Hp: Math.max(0, s.player1.hp),
 player2Hp: Math.max(0, s.player2.hp),
 player1MoveDistance: Math.round(s.player1.moveDistance),
 player2MoveDistance: Math.round(s.player2.moveDistance),
 player1Damage: s.player1.damageDealt,
 player2Damage: s.player2.damageDealt,
 player1ShieldBlocks: s.player1.shieldBlocks,
 player2ShieldBlocks: s.player2.shieldBlocks,
 winner,
 reason,
 duration: Math.round((GAME_DURATION - s.timeRemaining) * 10) / 10,
 };
 }

 // Time check
 if (s.timeRemaining <= 0) {
 let winner: 0 | 1 | 2 = 0;
 let reason = '';
 if (s.player1.hp > s.player2.hp) {
 winner = 1;
 reason = '时间耗尽，蓝方血量优势';
 } else if (s.player2.hp > s.player1.hp) {
 winner = 2;
 reason = '时间耗尽，橙方血量优势';
 } else if (s.player1.moveDistance > s.player2.moveDistance) {
 winner = 1;
 reason = '时间耗尽血量相同，蓝方移动距离优势';
 } else if (s.player2.moveDistance > s.player1.moveDistance) {
 winner = 2;
 reason = '时间耗尽血量相同，橙方移动距离优势';
 } else {
 winner = 0;
 reason = '时间耗尽，完全平局';
 }
 return {
 player1Hp: s.player1.hp,
 player2Hp: s.player2.hp,
 player1MoveDistance: Math.round(s.player1.moveDistance),
 player2MoveDistance: Math.round(s.player2.moveDistance),
 player1Damage: s.player1.damageDealt,
 player2Damage: s.player2.damageDealt,
 player1ShieldBlocks: s.player1.shieldBlocks,
 player2ShieldBlocks: s.player2.shieldBlocks,
 winner,
 reason,
 duration: GAME_DURATION,
 };
 }

 return null;
}

export type UseGameEngineReturn = ReturnType<typeof useGameEngine>;
