import { useRef, useEffect } from 'react';
import { Activity, Radio, BarChart3 } from 'lucide-react';
import type { UseSerialReturn } from '@/hooks/useSerial';
import type { EngineState } from '@/hooks/useGameEngine';

interface DataPanelProps {
 serial1: UseSerialReturn;
 serial2: UseSerialReturn;
 engineState: EngineState | null;
 side: 'left' | 'right';
}

export default function DataPanel({ serial1, serial2, engineState, side }: DataPanelProps) {
 const canvasRef1 = useRef<HTMLCanvasElement>(null);
 const canvasRef2 = useRef<HTMLCanvasElement>(null);
 const history1Ref = useRef<number[]>([]);
 const history2Ref = useRef<number[]>([]);

 // Traffic visualization
 useEffect(() => {
 const interval = setInterval(() => {
 history1Ref.current.push(serial1.packetsReceived + serial1.packetsSent);
 history2Ref.current.push(serial2.packetsReceived + serial2.packetsSent);
 if (history1Ref.current.length > 60) history1Ref.current.shift();
 if (history2Ref.current.length > 60) history2Ref.current.shift();

 drawTraffic(canvasRef1.current, history1Ref.current, '#008CFF');
 drawTraffic(canvasRef2.current, history2Ref.current, '#FF6A00');
 }, 500);
 return () => clearInterval(interval);
 }, [serial1, serial2]);

 return (
 <div className="w-[280px] h-full flex flex-col gap-2 p-2"
 style={{ backgroundColor: 'rgba(19, 27, 38, 0.95)', borderLeft: side === 'right' ? '1px solid #1A2639' : 'none', borderRight: side === 'left' ? '1px solid #1A2639' : 'none' }}>
 
 {/* Player 1 Data */}
 <div className="flex-1 flex flex-col">
 <div className="flex items-center gap-2 px-2 py-1 border-b" style={{ borderColor: '#1A2639' }}>
 <Radio className="w-3 h-3 text-[#008CFF]" />
 <span className="text-[#008CFF] font-mono text-xs font-bold">蓝方 数据流</span>
 </div>
 
 {/* Traffic graph */}
 <div className="p-2">
 <div className="flex items-center gap-1 mb-1">
 <Activity className="w-3 h-3 text-[#8A9BB3]" />
 <span className="text-[10px] text-[#8A9BB3] font-mono">通信流量</span>
 </div>
 <canvas ref={canvasRef1} width={260} height={60} className="w-full" style={{ backgroundColor: '#0A0E14' }} />
 </div>

 {/* Real-time logs */}
 <div className="flex-1 overflow-hidden flex flex-col px-2">
 <div className="flex items-center justify-between mb-1">
 <span className="text-[10px] text-[#8A9BB3] font-mono">实时日志</span>
 <span className="text-[10px] text-[#8A9BB3] font-mono">{serial1.logs.length} 条</span>
 </div>
 <div className="flex-1 overflow-y-auto font-mono text-[10px] space-y-0.5" style={{ maxHeight: '200px' }}>
 {serial1.logs.slice(-30).map((log, i) => (
 <div key={i} className="break-all leading-tight">
 <span style={{ color: log.direction === 'send' ? '#00F0FF' : '#00FF88' }}>
 {log.direction === 'send' ? '>>' : '<<'}
 </span>
 <span className="text-[#8A9BB3] ml-1">{log.data}</span>
 </div>
 ))}
 {serial1.logs.length === 0 && <span className="text-[#8A9BB3]/40">无数据</span>}
 </div>
 </div>
 </div>

 {/* Divider */}
 <div className="h-px" style={{ backgroundColor: '#1A2639' }} />

 {/* Player 2 Data */}
 <div className="flex-1 flex flex-col">
 <div className="flex items-center gap-2 px-2 py-1 border-b" style={{ borderColor: '#1A2639' }}>
 <Radio className="w-3 h-3 text-[#FF6A00]" />
 <span className="text-[#FF6A00] font-mono text-xs font-bold">橙方 数据流</span>
 </div>
 
 {/* Traffic graph */}
 <div className="p-2">
 <div className="flex items-center gap-1 mb-1">
 <Activity className="w-3 h-3 text-[#8A9BB3]" />
 <span className="text-[10px] text-[#8A9BB3] font-mono">通信流量</span>
 </div>
 <canvas ref={canvasRef2} width={260} height={60} className="w-full" style={{ backgroundColor: '#0A0E14' }} />
 </div>

 {/* Real-time logs */}
 <div className="flex-1 overflow-hidden flex flex-col px-2">
 <div className="flex items-center justify-between mb-1">
 <span className="text-[10px] text-[#8A9BB3] font-mono">实时日志</span>
 <span className="text-[10px] text-[#8A9BB3] font-mono">{serial2.logs.length} 条</span>
 </div>
 <div className="flex-1 overflow-y-auto font-mono text-[10px] space-y-0.5" style={{ maxHeight: '200px' }}>
 {serial2.logs.slice(-30).map((log, i) => (
 <div key={i} className="break-all leading-tight">
 <span style={{ color: log.direction === 'send' ? '#00F0FF' : '#00FF88' }}>
 {log.direction === 'send' ? '>>' : '<<'}
 </span>
 <span className="text-[#8A9BB3] ml-1">{log.data}</span>
 </div>
 ))}
 {serial2.logs.length === 0 && <span className="text-[#8A9BB3]/40">无数据</span>}
 </div>
 </div>
 </div>

 {/* Game Stats */}
 {engineState && (
 <>
 <div className="h-px" style={{ backgroundColor: '#1A2639' }} />
 <div className="p-2">
 <div className="flex items-center gap-1 mb-2">
 <BarChart3 className="w-3 h-3 text-[#00F0FF]" />
 <span className="text-[10px] text-[#00F0FF] font-mono font-bold">战局数据</span>
 </div>
 <div className="grid grid-cols-2 gap-1 text-[10px] font-mono">
 <DataRow label="弹丸数" value={engineState.bullets.length} />
 <DataRow label="粒子数" value={engineState.particles.length} />
 <DataRow label="帧数" value={engineState.frameCount} />
 <DataRow label="P1距离" value={Math.round(engineState.player1.moveDistance)} />
 <DataRow label="P2距离" value={Math.round(engineState.player2.moveDistance)} />
 <DataRow label="P1伤害" value={engineState.player1.damageDealt} />
 <DataRow label="P2伤害" value={engineState.player2.damageDealt} />
 </div>
 </div>
 </>
 )}
 </div>
 );
}

function DataRow({ label, value }: { label: string; value: number }) {
 return (
 <div className="flex justify-between px-1 py-0.5" style={{ backgroundColor: '#0A0E14' }}>
 <span className="text-[#8A9BB3]">{label}</span>
 <span className="text-white font-bold">{value}</span>
 </div>
 );
}

function drawTraffic(canvas: HTMLCanvasElement | null, data: number[], color: string) {
 if (!canvas || data.length < 2) return;
 const ctx = canvas.getContext('2d');
 if (!ctx) return;
 
 ctx.clearRect(0, 0, canvas.width, canvas.height);
 const max = Math.max(...data, 1);
 const w = canvas.width;
 const h = canvas.height;
 
 ctx.beginPath();
 ctx.strokeStyle = color;
 ctx.lineWidth = 1.5;
 
 for (let i = 0; i < data.length; i++) {
 const x = (i / (data.length - 1)) * w;
 const y = h - (data[i] / max) * h * 0.8 - 2;
 if (i === 0) ctx.moveTo(x, y);
 else ctx.lineTo(x, y);
 }
 ctx.stroke();
 
 // Fill
 ctx.lineTo(w, h);
 ctx.lineTo(0, h);
 ctx.closePath();
 ctx.fillStyle = color + '15';
 ctx.fill();
}
