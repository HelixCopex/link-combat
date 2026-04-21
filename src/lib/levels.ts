import type { LevelConfig } from '@/types/game';
import { ARENA_SIZE } from '@/types/game';

const S = ARENA_SIZE;

export const levels: LevelConfig[] = [
  {
    id: 1,
    name: '原型机库',
    nameEn: 'The Hangar',
    size: S,
    obstacles: [],
    bounceRule: 'standard',
    maxBounces: 1,
  },
];

export function getLevelById(id: number): LevelConfig {
 return levels.find(l => l.id === id) || levels[0];
}
