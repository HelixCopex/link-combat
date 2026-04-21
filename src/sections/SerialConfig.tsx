import { useState } from 'react';
import { Cable, Plug, Unplug, Settings, Trash2, Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { UseSerialReturn } from '@/hooks/useSerial';

interface SerialConfigProps {
  serial1: UseSerialReturn;
  serial2: UseSerialReturn;
  onStartMatch: () => void;
  onBack: () => void;
  keyboardControls: boolean;
  onToggleKeyboard: () => void;
}

export default function SerialConfig({ serial1, serial2, onStartMatch, onBack, keyboardControls, onToggleKeyboard }: SerialConfigProps) {
  const [baud1, setBaud1] = useState(115200);
  const [baud2, setBaud2] = useState(115200);
  const [error, setError] = useState('');
  const [pinging1, setPinging1] = useState(false);
  const [pinging2, setPinging2] = useState(false);

  const handleConnect = async (player: number) => {
    setError('');
    const serial = player === 1 ? serial1 : serial2;
    const baud = player === 1 ? baud1 : baud2;
    try {
      await serial.connect({ baudRate: baud });
    } catch (err: any) {
      setError(err.message || '连接失败');
    }
  };

  const handleDisconnect = async (player: number) => {
    const serial = player === 1 ? serial1 : serial2;
    if (player === 1) setPinging1(false);
    else setPinging2(false);
    await serial.disconnect();
  };

  const togglePing = (player: number) => {
    const serial = player === 1 ? serial1 : serial2;
    const isPinging = player === 1 ? pinging1 : pinging2;
    if (isPinging) {
      serial.stopPing();
      if (player === 1) setPinging1(false);
      else setPinging2(false);
    } else {
      serial.startPing();
      if (player === 1) setPinging1(true);
      else setPinging2(true);
    }
  };

  const bothConnected = serial1.connected && serial2.connected;
  const canStart = bothConnected || keyboardControls;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6"
      style={{ backgroundImage: 'url(/bg_cyber_arena.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' }}>

      <div className="absolute inset-0 bg-[#0A0E14]/80" />

      <div className="relative z-10 w-full max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <button onClick={onBack} className="text-[#00F0FF] hover:text-white transition-colors font-mono text-sm">
            {'<'} 返回
          </button>
          <h1 className="text-2xl font-bold text-white font-mono tracking-wider">
            <Cable className="inline w-5 h-5 mr-2 text-[#00F0FF]" />
            硬件连接控制台
          </h1>
          <div className="w-16" />
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 p-3 border border-[#FF003C] bg-[#FF003C]/10 text-[#FF003C] font-mono text-sm">
            {error}
          </div>
        )}

        {/* Not supported warning */}
        {(!serial1.isSupported || !serial2.isSupported) && (
          <div className="mb-4 p-3 border border-[#FF6A00] bg-[#FF6A00]/10 text-[#FF6A00] font-mono text-sm">
            你的浏览器不支持 Web Serial API！请使用较新版本 Edge 或 Chrome (89+) 浏览器。
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Player 1 */}
          <SerialPanel
            playerNum={1}
            color="#008CFF"
            connected={serial1.connected}
            pinging={pinging1}
            baud={baud1}
            onBaudChange={setBaud1}
            onConnect={() => handleConnect(1)}
            onDisconnect={() => handleDisconnect(1)}
            onTogglePing={() => togglePing(1)}
            onClearLogs={serial1.clearLogs}
            logs={serial1.logs}
            stats={{
              bytesSent: serial1.bytesSent,
              bytesReceived: serial1.bytesReceived,
              packetsSent: serial1.packetsSent,
              packetsReceived: serial1.packetsReceived,
            }}
          />

          {/* Player 2 */}
          <SerialPanel
            playerNum={2}
            color="#FF6A00"
            connected={serial2.connected}
            pinging={pinging2}
            baud={baud2}
            onBaudChange={setBaud2}
            onConnect={() => handleConnect(2)}
            onDisconnect={() => handleDisconnect(2)}
            onTogglePing={() => togglePing(2)}
            onClearLogs={serial2.clearLogs}
            logs={serial2.logs}
            stats={{
              bytesSent: serial2.bytesSent,
              bytesReceived: serial2.bytesReceived,
              packetsSent: serial2.packetsSent,
              packetsReceived: serial2.packetsReceived,
            }}
          />
        </div>

        {/* Keyboard Debug Toggle */}
        <div className="mt-6 flex justify-center">
          <button
            onClick={onToggleKeyboard}
            className={`flex items-center gap-2 px-4 py-2 font-mono text-xs border transition-all ${
              keyboardControls
                ? 'border-[#00FF88] text-[#00FF88] bg-[#00FF88]/10'
                : 'border-[#1A2639] text-[#8A9BB3] hover:border-[#8A9BB3]'
            }`}
          >
            <Keyboard className="w-3 h-3" />
            {keyboardControls ? '键盘调试: 已启用' : '键盘调试: 已禁用'}
          </button>
        </div>
        {keyboardControls && (
          <div className="mt-2 text-center text-[#8A9BB3] font-mono text-[10px] space-y-1">
            <p>蓝方: W前进 S后退 A左转 D右转 空格开火</p>
            <p>橙方: I前进 K后退 J左转 L右转 回车开火</p>
          </div>
        )}

        {/* Start Match Button */}
        <div className="mt-6 flex justify-center">
          <Button
            onClick={onStartMatch}
            disabled={!canStart}
            className={`px-12 py-6 text-lg font-mono font-bold tracking-wider transition-all duration-300 ${
              canStart
                ? 'bg-[#00FF88] hover:bg-[#00FF88]/80 text-[#0A0E14] shadow-[0_0_20px_rgba(0,255,136,0.4)]'
                : 'bg-[#131B26] text-[#8A9BB3] cursor-not-allowed border border-[#1A2639]'
            }`}
          >
            {bothConnected ? '开始比赛' : keyboardControls ? '键盘调试开始' : '等待连接...'}
          </Button>
        </div>
      </div>
    </div>
  );
}

interface SerialPanelProps {
  playerNum: number;
  color: string;
  connected: boolean;
  pinging: boolean;
  baud: number;
  onBaudChange: (v: number) => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onTogglePing: () => void;
  onClearLogs: () => void;
  logs: { direction: 'send' | 'recv'; data: string; timestamp: number }[];
  stats: { bytesSent: number; bytesReceived: number; packetsSent: number; packetsReceived: number };
}

function SerialPanel({ playerNum, color, connected, pinging, baud, onBaudChange, onConnect, onDisconnect, onTogglePing, onClearLogs, logs, stats }: SerialPanelProps) {
  return (
    <div className="border" style={{ borderColor: connected ? color : '#1A2639', backgroundColor: 'rgba(19, 27, 38, 0.9)' }}>
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: '#1A2639' }}>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3" style={{ backgroundColor: connected ? '#00FF88' : '#FF003C', boxShadow: connected ? '0 0 8px #00FF88' : '0 0 8px #FF003C' }} />
          <span className="text-white font-mono font-bold" style={{ color }}>
            选手{playerNum === 1 ? '一' : '二'}
          </span>
          <span className="text-[#8A9BB3] font-mono text-xs">
            {connected ? '已连接' : '未连接'}
          </span>
        </div>
        <Settings className="w-4 h-4 text-[#8A9BB3]" />
      </div>

      {/* Config */}
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-[#8A9BB3] font-mono text-xs">波特率</Label>
            <Input
              type="number"
              value={baud}
              onChange={(e) => onBaudChange(Number(e.target.value))}
              disabled={connected}
              className="bg-[#0A0E14] border-[#1A2639] text-white font-mono text-sm mt-1"
            />
          </div>
          <div className="flex items-end gap-2">
            {!connected ? (
              <Button
                onClick={onConnect}
                className="w-full font-mono text-sm"
                style={{ backgroundColor: color, color: '#0A0E14' }}
              >
                <Plug className="w-4 h-4 mr-1" /> 连接
              </Button>
            ) : (
              <>
                <Button
                  onClick={onDisconnect}
                  variant="outline"
                  className="flex-1 font-mono text-sm border-[#FF003C] text-[#FF003C] hover:bg-[#FF003C]/10"
                >
                  <Unplug className="w-4 h-4 mr-1" /> 断开
                </Button>
                <Button
                  onClick={onTogglePing}
                  variant="outline"
                  className={`flex-1 font-mono text-sm border transition-all ${
                    pinging
                      ? 'border-[#00FF88] text-[#00FF88] bg-[#00FF88]/10'
                      : 'border-[#00F0FF] text-[#00F0FF] hover:bg-[#00F0FF]/10'
                  }`}
                >
                  {pinging ? '停止PING' : '开始PING'}
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-2 text-center">
          <StatBox label="发包" value={stats.packetsSent} color="#00F0FF" />
          <StatBox label="收包" value={stats.packetsReceived} color="#00FF88" />
          <StatBox label="发送B" value={stats.bytesSent} color="#008CFF" />
          <StatBox label="接收B" value={stats.bytesReceived} color={playerNum === 1 ? '#008CFF' : '#FF6A00'} />
        </div>
      </div>

      {/* Logs */}
      <div className="px-4 pb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[#8A9BB3] font-mono text-xs">数据日志</span>
          <button onClick={onClearLogs} className="text-[#8A9BB3] hover:text-[#FF003C] transition-colors">
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
        <div
          className="h-40 overflow-y-auto font-mono text-xs p-2 border"
          style={{ backgroundColor: '#0A0E14', borderColor: '#1A2639' }}
        >
          {logs.length === 0 && (
            <span className="text-[#8A9BB3]/50">等待数据...</span>
          )}
          {logs.map((log, i) => (
            <div key={i} className="mb-1 break-all">
              <span className={log.direction === 'send' ? 'text-[#00F0FF]' : 'text-[#00FF88]'}>
                {log.direction === 'send' ? '>>' : '<<'}
              </span>
              <span className="text-[#8A9BB3] ml-1">{log.data}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="p-1" style={{ backgroundColor: '#0A0E14' }}>
      <div className="text-[10px] text-[#8A9BB3] font-mono">{label}</div>
      <div className="text-sm font-mono font-bold" style={{ color }}>{value}</div>
    </div>
  );
}
