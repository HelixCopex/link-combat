// 游戏核心类型定义

export interface Vec2 {
 x: number;
 y: number;
}

export interface PlayerState {
 id: number;
 pos: Vec2;
 angle: number; // 0-360度，0为右方
 hp: number;
 maxHp: number;
 radius: number;
 shieldAngle: number; // 盾的扇形角度 (120度)
 shieldRadius: number;
 isFiring: boolean;
 fireCooldown: number;
 fireCooldownMax: number;
 moveDistance: number;
 damageDealt: number;
 shieldBlocks: number;
 isHit: boolean;
 hitTimer: number;
 thrusterParticles: Particle[];
 color: string;
 glowColor: string;
 name: string;
}

export interface Bullet {
 id: number;
 pos: Vec2;
 vel: Vec2;
 owner: number; // 1 或 2
 radius: number;
 bounces: number;
 maxBounces: number;
 trail: Vec2[];
 alive: boolean;
}

export interface Particle {
 pos: Vec2;
 vel: Vec2;
 life: number;
 maxLife: number;
 color: string;
 size: number;
}

export interface Obstacle {
 x: number;
 y: number;
 width: number;
 height: number;
 type: 'wall' | 'laser';
}

export interface LevelConfig {
 id: number;
 name: string;
 nameEn: string;
 size: number;
 obstacles: Obstacle[];
 bounceRule: 'standard' | 'ricochet' | 'destroy';
 maxBounces: number;
 laserDamage?: number;
}

export interface SerialConfig {
 portName: string;
 baudRate: number;
 dataBits: number;
 stopBits: number;
 parity: string;
}

export interface SerialLogEntry {
 timestamp: number;
 direction: 'send' | 'recv';
 player: number;
 data: string;
}

export interface GameStats {
 player1Hp: number;
 player2Hp: number;
 player1MoveDistance: number;
 player2MoveDistance: number;
 player1Damage: number;
 player2Damage: number;
 player1ShieldBlocks: number;
 player2ShieldBlocks: number;
 winner: number | 0; // 0 = draw
 reason: string;
 duration: number;
}

export interface ControlCommand {
 mv: number; // -1 后退, 0 停止, 1 前进
 rt: number; // -1 左转, 0 停止, 1 右转
 fr: number; // 0/1 开火
}

export interface GameStateMessage {
 t: number;
 p1: { x: number; y: number; a: number; hp: number };
 p2: { x: number; y: number; a: number; hp: number };
}

export type GamePhase = 
 | 'MENU'
 | 'SERIAL_CONFIG'
 | 'SETUP_MATCH'
 | 'COUNTDOWN'
 | 'PLAYING'
 | 'MATCH_END';

export const GAME_DURATION = 120; // 2分钟
export const ARENA_SIZE = 500;
export const PLAYER_SPEED = 3;
export const PLAYER_ROT_SPEED = 3;
export const BULLET_SPEED = 32;
export const FIRE_COOLDOWN = 15; // frames (0.25s at 60fps)
export const PLAYER_RADIUS = 20;
export const SHIELD_ANGLE = 120; // degrees
export const SHIELD_RADIUS = 28;
export const BULLET_RADIUS = 4;
export const MAX_BOUNCES_STANDARD = 1;
export const MAX_BOUNCES_RICOCHET = 5;
