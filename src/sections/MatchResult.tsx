import { Trophy, Skull, Equal, Footprints, Crosshair, Shield, Clock, RotateCcw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { GameStats } from '@/types/game';

interface MatchResultProps {
 stats: GameStats;
 onRestart: () => void;
 onHome: () => void;
}

export default function MatchResult({ stats, onRestart, onHome }: MatchResultProps) {
 const winnerText = stats.winner === 1 ? '蓝方 获胜' : stats.winner === 2 ? '橙方 获胜' : '平局';
 const winnerColor = stats.winner === 1 ? '#008CFF' : stats.winner === 2 ? '#FF6A00' : '#00F0FF';
 const WinnerIcon = stats.winner === 0 ? Equal : Trophy;

 const statRows = [
 { label: '剩余血量', p1: stats.player1Hp, p2: stats.player2Hp, icon: Skull, suffix: ' HP', color: '#FF003C' },
 { label: '造成伤害', p1: stats.player1Damage, p2: stats.player2Damage, icon: Crosshair, suffix: '', color: '#FF6A00' },
 { label: '移动距离', p1: stats.player1MoveDistance, p2: stats.player2MoveDistance, icon: Footprints, suffix: '', color: '#00F0FF' },
 { label: '护盾格挡', p1: stats.player1ShieldBlocks, p2: stats.player2ShieldBlocks, icon: Shield, suffix: '', color: '#00FF88' },
 ];

 return (
 <div className="absolute inset-0 z-50 flex items-center justify-center"
 style={{ backgroundColor: 'rgba(10, 14, 20, 0.92)' }}>
 
 <div className="w-full max-w-lg border overflow-hidden"
 style={{ borderColor: winnerColor, backgroundColor: 'rgba(19, 27, 38, 0.98)', boxShadow: `0 0 40px ${winnerColor}30` }}>
 
 {/* Header */}
 <div className="p-6 text-center border-b" style={{ borderColor: '#1A2639' }}>
 <WinnerIcon className="w-12 h-12 mx-auto mb-3" style={{ color: winnerColor, filter: `drop-shadow(0 0 10px ${winnerColor})` }} />
 <h2 className="text-3xl font-bold font-mono tracking-wider" style={{ color: winnerColor, textShadow: `0 0 15px ${winnerColor}80` }}>
 {winnerText}
 </h2>
 <p className="text-[#8A9BB3] font-mono text-sm mt-2">
 <Clock className="w-3 h-3 inline mr-1" />
 比赛用时 {stats.duration.toFixed(1)}s | {stats.reason}
 </p>
 </div>

 {/* Stats Table */}
 <div className="p-4 space-y-2">
 {/* Header Row */}
 <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-[#8A9BB3] font-mono pb-2 border-b" style={{ borderColor: '#1A2639' }}>
 <span className="text-[#008CFF] font-bold">蓝方</span>
 <span>数据项</span>
 <span className="text-[#FF6A00] font-bold">橙方</span>
 </div>

 {statRows.map((row, i) => (
 <div key={i} className="grid grid-cols-3 gap-2 text-center items-center py-2" style={{ backgroundColor: i % 2 === 0 ? '#0A0E14' : 'transparent' }}>
 <span className="text-white font-mono font-bold">{row.p1}{row.suffix}</span>
 <span className="text-[#8A9BB3] font-mono text-xs flex items-center justify-center gap-1">
 <row.icon className="w-3 h-3" style={{ color: row.color }} />
 {row.label}
 </span>
 <span className="text-white font-mono font-bold">{row.p2}{row.suffix}</span>
 </div>
 ))}
 </div>

 {/* Actions */}
 <div className="p-4 flex gap-3 border-t" style={{ borderColor: '#1A2639' }}>
 <Button
 onClick={onHome}
 variant="outline"
 className="flex-1 font-mono border-[#1A2639] text-[#8A9BB3] hover:text-white hover:border-[#00F0FF]"
 >
 <Home className="w-4 h-4 mr-1" /> 返回控制台
 </Button>
 <Button
 onClick={onRestart}
 className="flex-1 font-mono bg-[#00F0FF] hover:bg-[#00F0FF]/80 text-[#0A0E14]"
 >
 <RotateCcw className="w-4 h-4 mr-1" /> 再来一局
 </Button>
 </div>
 </div>
 </div>
 );
}
