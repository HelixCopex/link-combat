import { Heart, Crosshair, Shield, Timer, MapPin } from 'lucide-react';
import type { EngineState } from '@/hooks/useGameEngine';
import type { LevelConfig } from '@/types/game';

interface GameHUDProps {
 engineState: EngineState;
 level: LevelConfig;
}

export default function GameHUD({ engineState, level }: GameHUDProps) {
 const { player1, player2, timeRemaining } = engineState;
 const isLowTime = timeRemaining <= 10;

 const formatTime = (t: number) => {
 const m = Math.floor(t / 60);
 const s = Math.floor(t % 60);
 return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
 };

 return (
 <div className="absolute inset-x-0 top-0 z-20 pointer-events-none">
 <div className="flex items-start justify-between px-4 py-3">
 {/* Player 1 Status */}
 <div className="w-64 space-y-2">
 <div className="flex items-center gap-2">
 <Crosshair className="w-4 h-4 text-[#008CFF]" />
 <span className="text-[#008CFF] font-mono font-bold text-sm">蓝方</span>
 </div>
 
 {/* HP Bar */}
 <div className="relative h-5 overflow-hidden" style={{ backgroundColor: '#0A0E14', border: '1px solid #1A2639' }}>
 <div
 className="h-full transition-all duration-200"
 style={{
 width: `${player1.hp}%`,
 backgroundColor: player1.hp > 50 ? '#008CFF' : player1.hp > 20 ? '#FF6A00' : '#FF003C',
 boxShadow: player1.hp > 50 ? '0 0 10px rgba(0, 140, 255, 0.5)' : player1.hp > 20 ? '0 0 10px rgba(255, 106, 0, 0.5)' : '0 0 10px rgba(255, 0, 60, 0.8)',
 }}
 />
 <div className="absolute inset-0 flex items-center justify-center">
 <span className="text-white font-mono text-xs font-bold drop-shadow">
 <Heart className="w-3 h-3 inline mr-1" />
 {Math.round(player1.hp)} / 100
 </span>
 </div>
 </div>

 {/* Stats */}
 <div className="flex gap-3 text-[10px] font-mono">
 <span className="text-[#8A9BB3]">
 <MapPin className="w-3 h-3 inline mr-0.5" />
 X:{Math.round(player1.pos.x)} Y:{Math.round(player1.pos.y)}
 </span>
 <span className="text-[#8A9BB3]">
 <Shield className="w-3 h-3 inline mr-0.5" />
 {player1.shieldBlocks}
 </span>
 </div>

 {/* Fire cooldown indicator */}
 <div className="h-1 overflow-hidden" style={{ backgroundColor: '#0A0E14' }}>
 <div
 className="h-full bg-[#008CFF] transition-all duration-100"
 style={{ width: `${(1 - player1.fireCooldown / player1.fireCooldownMax) * 100}%` }}
 />
 </div>
 </div>

 {/* Center Timer */}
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

 {/* Player 2 Status */}
 <div className="w-64 space-y-2 text-right">
 <div className="flex items-center gap-2 justify-end">
 <span className="text-[#FF6A00] font-mono font-bold text-sm">橙方</span>
 <Crosshair className="w-4 h-4 text-[#FF6A00]" />
 </div>
 
 {/* HP Bar */}
 <div className="relative h-5 overflow-hidden" style={{ backgroundColor: '#0A0E14', border: '1px solid #1A2639' }}>
 <div
 className="h-full transition-all duration-200 ml-auto"
 style={{
 width: `${player2.hp}%`,
 backgroundColor: player2.hp > 50 ? '#FF6A00' : player2.hp > 20 ? '#FF6A00' : '#FF003C',
 boxShadow: player2.hp > 50 ? '0 0 10px rgba(255, 106, 0, 0.5)' : player2.hp > 20 ? '0 0 10px rgba(255, 106, 0, 0.5)' : '0 0 10px rgba(255, 0, 60, 0.8)',
 }}
 />
 <div className="absolute inset-0 flex items-center justify-center">
 <span className="text-white font-mono text-xs font-bold drop-shadow">
 {Math.round(player2.hp)} / 100
 <Heart className="w-3 h-3 inline ml-1" />
 </span>
 </div>
 </div>

 {/* Stats */}
 <div className="flex gap-3 text-[10px] font-mono justify-end">
 <span className="text-[#8A9BB3]">
 {player2.shieldBlocks}
 <Shield className="w-3 h-3 inline ml-0.5" />
 </span>
 <span className="text-[#8A9BB3]">
 X:{Math.round(player2.pos.x)} Y:{Math.round(player2.pos.y)}
 <MapPin className="w-3 h-3 inline ml-0.5" />
 </span>
 </div>

 {/* Fire cooldown indicator */}
 <div className="h-1 overflow-hidden" style={{ backgroundColor: '#0A0E14' }}>
 <div
 className="h-full bg-[#FF6A00] transition-all duration-100 ml-auto"
 style={{ width: `${(1 - player2.fireCooldown / player2.fireCooldownMax) * 100}%` }}
 />
 </div>
 </div>
 </div>
 </div>
 );
}
