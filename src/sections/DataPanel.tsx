import { useEffect, useRef } from 'react';
import { Radio, Heart, MapPin, Shield, Zap } from 'lucide-react';
import type { UseSerialReturn } from '@/hooks/useSerial';
import type { EngineState } from '@/hooks/useGameEngine';

interface DataPanelProps {
  serial1: UseSerialReturn;
  serial2: UseSerialReturn;
  engineState: EngineState | null;
  side: 'left' | 'right';
}

export default function DataPanel({ serial1, serial2, engineState, side }: DataPanelProps) {
  const serial = side === 'left' ? serial1 : serial2;
  const color = side === 'left' ? '#008CFF' : '#FF6A00';
  const playerName = side === 'left' ? '蓝方' : '橙方';
  const player = side === 'left' ? engineState?.player1 : engineState?.player2;
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [serial.logs]);

  return (
    <div
      className={`w-[280px] h-full flex flex-col gap-2 p-2 animate-slide-in-${side}`}
      style={{
        backgroundColor: 'rgba(19, 27, 38, 0.95)',
        borderLeft: side === 'right' ? '1px solid #1A2639' : 'none',
        borderRight: side === 'left' ? '1px solid #1A2639' : 'none',
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-2 py-1 border-b shrink-0" style={{ borderColor: '#1A2639' }}>
        <Radio className="w-3 h-3" style={{ color }} />
        <span className="font-mono text-xs font-bold" style={{ color }}>{playerName} 数据流</span>
      </div>

      {/* Player Stats - Fixed at top */}
      {player && (
        <div className="px-2 shrink-0 space-y-2">
          {/* HP Bar */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-[#8A9BB3] font-mono flex items-center gap-1">
                <Heart className="w-3 h-3" style={{ color }} />
                血量
              </span>
              <span className="text-[10px] font-mono font-bold" style={{ color }}>
                {Math.round(player.hp)} / {player.maxHp}
              </span>
            </div>
            <div className="relative h-4 overflow-hidden" style={{ backgroundColor: '#0A0E14', border: '1px solid #1A2639' }}>
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${player.hp}%`,
                  backgroundColor: player.hp > 50 ? color : player.hp > 20 ? '#FF6A00' : '#FF003C',
                  boxShadow: player.hp > 50 ? `0 0 10px ${color}80` : player.hp > 20 ? '0 0 10px rgba(255, 106, 0, 0.5)' : '0 0 10px rgba(255, 0, 60, 0.8)',
                }}
              />
            </div>
          </div>

          {/* Stats with icons */}
          <div className="flex items-center gap-3 text-[10px] font-mono">
            <span className="text-[#8A9BB3] flex items-center gap-1">
              <MapPin className="w-3 h-3" style={{ color }} />
              X:{Math.round(player.pos.x)} Y:{Math.round(player.pos.y)}
            </span>
            <span className="text-[#8A9BB3] flex items-center gap-1">
              <Shield className="w-3 h-3" style={{ color }} />
              {player.shieldBlocks}
            </span>
          </div>

          {/* Fire cooldown */}
          <div className="flex items-center gap-2 text-[10px] font-mono">
            <Zap className="w-3 h-3" style={{ color }} />
            <div className="flex-1 h-1.5 overflow-hidden" style={{ backgroundColor: '#0A0E14', border: '1px solid #1A2639' }}>
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${(1 - player.fireCooldown / player.fireCooldownMax) * 100}%`,
                  backgroundColor: color,
                  boxShadow: `0 0 6px ${color}80`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Real-time logs - Fixed height */}
      <div className="flex flex-col px-2" style={{ height: '240px' }}>
        <div className="flex items-center justify-between mb-1 shrink-0">
          <span className="text-[10px] text-[#8A9BB3] font-mono">实时日志</span>
          <span className="text-[10px] text-[#8A9BB3] font-mono">{serial.logs.length} 条</span>
        </div>
        <div
          className="flex-1 overflow-y-auto font-mono text-[10px] space-y-0.5 border p-1"
          style={{ backgroundColor: '#0A0E14', borderColor: '#1A2639' }}
        >
          {serial.logs.slice(-100).map((log, i) => (
            <div key={i} className="break-all leading-tight">
              <span style={{ color: log.direction === 'send' ? '#00F0FF' : '#00FF88' }}>
                {log.direction === 'send' ? '>>' : '<<'}
              </span>
              <span className="text-[#8A9BB3] ml-1">{log.data}</span>
            </div>
          ))}
          {serial.logs.length === 0 && <span className="text-[#8A9BB3]/40">无数据</span>}
          <div ref={logsEndRef} />
        </div>
      </div>

      {/* Game Stats */}
      {engineState && (
        <>
          <div className="h-px shrink-0" style={{ backgroundColor: '#1A2639' }} />
          <div className="p-2 shrink-0">
            <div className="flex items-center gap-1 mb-2">
              <span className="text-[10px] font-mono font-bold" style={{ color }}>战局数据</span>
            </div>
            <div className="grid grid-cols-2 gap-1 text-[10px] font-mono">
              <DataRow label="弹丸数" value={engineState.bullets.length} />
              <DataRow label="帧数" value={engineState.frameCount} />
              {side === 'left' ? (
                <>
                  <DataRow label="移动距离" value={Math.round(engineState.player1.moveDistance)} />
                  <DataRow label="造成伤害" value={engineState.player1.damageDealt} />
                </>
              ) : (
                <>
                  <DataRow label="移动距离" value={Math.round(engineState.player2.moveDistance)} />
                  <DataRow label="造成伤害" value={engineState.player2.damageDealt} />
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function DataRow({ label, value, valueColor }: { label: string; value: number | string; valueColor?: string }) {
  return (
    <div className="flex justify-between px-1 py-0.5" style={{ backgroundColor: '#0A0E14' }}>
      <span className="text-[#8A9BB3]">{label}</span>
      <span className="font-bold" style={{ color: valueColor || '#FFFFFF' }}>{value}</span>
    </div>
  );
}
