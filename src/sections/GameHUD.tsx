import { Timer } from 'lucide-react';
import type { EngineState } from '@/hooks/useGameEngine';
import type { LevelConfig } from '@/types/game';

interface GameHUDProps {
  engineState: EngineState;
  level: LevelConfig;
}

export default function GameHUD({ engineState, level }: GameHUDProps) {
  const { timeRemaining } = engineState;
  const isLowTime = timeRemaining <= 10;

  const formatTime = (t: number) => {
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="absolute inset-x-0 top-0 z-20 pointer-events-none flex justify-center pt-3">
      {/* Center Timer Only */}
      <div className="flex flex-col items-center">
        <div className="text-[10px] text-[#8A9BB3] font-mono mb-1 flex items-center gap-1">
          <Timer className="w-3 h-3" />
          剩余时间
        </div>
        <div
          className={`text-4xl font-mono font-bold tracking-wider ${isLowTime ? 'animate-pulse' : ''}`}
          style={{
            color: isLowTime ? '#FF003C' : '#00F0FF',
            textShadow: isLowTime ? '0 0 15px rgba(255, 0, 60, 0.8)' : '0 0 10px rgba(0, 240, 255, 0.5)',
          }}
        >
          {formatTime(timeRemaining)}
        </div>
        <div className="text-[10px] text-[#8A9BB3] font-mono mt-1">
          LV.{level.id} {level.name}
        </div>
      </div>
    </div>
  );
}
