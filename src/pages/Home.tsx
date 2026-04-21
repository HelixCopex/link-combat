import { useState, useCallback, useEffect, useRef } from 'react';
import { Zap, ChevronRight, Cpu, Gamepad2, Settings, Play, Pause, RotateCcw, Radio, Activity, Github, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { GameStats, LevelConfig, GamePhase, ControlCommand } from '@/types/game';
import { levels } from '@/lib/levels';
import { useSerial } from '@/hooks/useSerial';
import { useGameEngine } from '@/hooks/useGameEngine';
import GameCanvas from '@/sections/GameCanvas';
import GameHUD from '@/sections/GameHUD';
import SerialConfig from '@/sections/SerialConfig';
import DataPanel from '@/sections/DataPanel';
import MatchResult from '@/sections/MatchResult';
import CyberParticles from '@/components/CyberParticles';

export default function Home() {
 const [phase, setPhase] = useState<GamePhase>('MENU');
 const [selectedLevel, setSelectedLevel] = useState<LevelConfig>(levels[0]);
 const [matchResult, setMatchResult] = useState<GameStats | null>(null);
 const [showDataPanel, setShowDataPanel] = useState(true);
 const [countdown, setCountdown] = useState(3);
 const [isPaused, setIsPaused] = useState(false);
 const [keyboardControls, setKeyboardControls] = useState(false);

  const serial1 = useSerial(1);
  const serial2 = useSerial(2);
  const serial1Ref = useRef(serial1);
  const serial2Ref = useRef(serial2);
  serial1Ref.current = serial1;
  serial2Ref.current = serial2;

  const engine = useGameEngine();
  const engineRef = useRef(engine);
  engineRef.current = engine;
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Keyboard controls for testing (when no serial connected)
  useEffect(() => {
    if (!keyboardControls) return;
    
    const keys: Record<string, boolean> = {};
    const handleKeyDown = (e: KeyboardEvent) => { keys[e.key.toLowerCase()] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keys[e.key.toLowerCase()] = false; };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const interval = setInterval(() => {
      // Player 1: WASD + Space
      const cmd1: ControlCommand = {
        mv: keys['w'] ? 1 : keys['s'] ? -1 : 0,
        rt: keys['a'] ? -1 : keys['d'] ? 1 : 0,
        fr: keys[' '] ? 1 : 0,
      };
      // Player 2: IJKL + Enter
      const cmd2: ControlCommand = {
        mv: keys['i'] ? 1 : keys['k'] ? -1 : 0,
        rt: keys['j'] ? -1 : keys['l'] ? 1 : 0,
        fr: keys['enter'] ? 1 : 0,
      };
      engineRef.current.updateCommands(1, cmd1);
      engineRef.current.updateCommands(2, cmd2);
    }, 16);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      clearInterval(interval);
    };
  }, [keyboardControls]);

 // Receive serial commands
 useEffect(() => {
 if (phase !== 'PLAYING') return;
 
 if (serial1.lastCommand && !keyboardControls) {
 engine.updateCommands(1, serial1.lastCommand);
 }
 }, [serial1.lastCommand, phase, keyboardControls, engine]);

 useEffect(() => {
 if (phase !== 'PLAYING') return;
 
 if (serial2.lastCommand && !keyboardControls) {
 engine.updateCommands(2, serial2.lastCommand);
 }
 }, [serial2.lastCommand, phase, keyboardControls, engine]);

 // Game end callback
 useEffect(() => {
 engine.setOnGameEnd((stats) => {
 setMatchResult(stats);
 setPhase('MATCH_END');
 serial1Ref.current.stopGameDataLoop();
 serial2Ref.current.stopGameDataLoop();
 });
 }, [engine]);

 const handleStartMatch = useCallback(() => {
 setPhase('COUNTDOWN');
 setCountdown(3);
 engine.init(selectedLevel);
 setMatchResult(null);

 // Stop any PING loops before match starts
 serial1Ref.current.stopPing();
 serial2Ref.current.stopPing();

 // Countdown
 let count = 3;
 countdownRef.current = setInterval(() => {
 count--;
 setCountdown(count);
 if (count <= 0) {
 if (countdownRef.current) clearInterval(countdownRef.current);
 setPhase('PLAYING');
 engine.start();

          // Start sending game data via serial
          const getData = () => {
            const s = engineRef.current.state;
            if (!s) return {};
            return {
              p1: { x: Math.round(s.player1.pos.x), y: Math.round(s.player1.pos.y), a: Math.round(s.player1.angle), hp: Math.round(s.player1.hp) },
              p2: { x: Math.round(s.player2.pos.x), y: Math.round(s.player2.pos.y), a: Math.round(s.player2.angle), hp: Math.round(s.player2.hp) },
            };
          };
 serial1Ref.current.startGameDataLoop(getData);
 serial2Ref.current.startGameDataLoop(getData);
 }
 }, 1000);
 }, [selectedLevel, engine]);

 const handleRestart = useCallback(() => {
 setMatchResult(null);
 setPhase('SETUP_MATCH');
 engine.stop();
 }, [engine]);

 const handlePause = useCallback(() => {
 if (isPaused) {
 setIsPaused(false);
 engine.start();
 } else {
 setIsPaused(true);
 engine.stop();
 }
 }, [isPaused, engine]);

 const handleToggleKeyboard = useCallback(() => {
 setKeyboardControls(prev => !prev);
 }, []);

 // MENU phase
 if (phase === 'MENU') {
 return (
 <div className="w-screen h-screen flex flex-col items-center justify-center relative overflow-hidden">
 <CyberParticles />
 <div className="absolute inset-0 bg-[#0A0E14]/60" />
 
 <div className="relative z-10 text-center animate-fade-in-up">
 <div className="mb-2">
 <Cpu className="w-10 h-10 text-[#00F0FF] mx-auto mb-4" style={{ filter: 'drop-shadow(0 0 10px rgba(0, 240, 255, 0.5))' }} />
 </div>
 <h1 className="text-5xl font-bold text-white font-mono tracking-[0.1em] mb-2"
 style={{ textShadow: '0 0 30px rgba(0, 240, 255, 0.6)' }}>
 COMBAT::LINK 连携竞技
 </h1>
 <p className="text-[#00F0FF] text-2xl tracking-widest mb-10">
 黑龙江大学嵌入式程序对抗大赛 2026
 </p>

 <div className="space-y-4 animate-fade-in" style={{ animationDelay: '0.2s', animationFillMode: 'both' }}>
 <button
 onClick={() => setPhase('SERIAL_CONFIG')}
 className="group flex items-center gap-3 mx-auto px-8 py-4 border border-[#00F0FF] text-[#00F0FF] font-mono font-bold tracking-wider hover:bg-[#00F0FF] hover:text-[#0A0E14] transition-all duration-300"
 style={{ boxShadow: '0 0 15px rgba(0, 240, 255, 0.2)' }}
 >
 <Zap className="w-5 h-5" />
 进入控制台
 <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
 </button>

 <div className="flex items-center justify-center gap-4 text-[#8A9BB3] font-mono text-xs">
 <span className="flex items-center gap-1">
 <Gamepad2 className="w-3 h-3" /> 单片机控制模拟射击
 </span>
 <span>|</span>
 <span className="flex items-center gap-1">
 <Radio className="w-3 h-3" /> 基于 Web Serial API
 </span>
 </div>

 <button
 onClick={handleToggleKeyboard}
 className={`flex items-center gap-2 mx-auto mt-6 px-4 py-2 font-mono text-xs border transition-all duration-300 ${
 keyboardControls 
 ? 'border-[#00FF88] text-[#00FF88] bg-[#00FF88]/10' 
 : 'border-[#1A2639] text-[#8A9BB3] hover:border-[#8A9BB3]'
 }`}
 >
 <Activity className="w-3 h-3" />
 {keyboardControls ? '键盘控制: 已启用' : '键盘控制: 已禁用'}
 </button>
 {keyboardControls && (
 <div className="text-[#8A9BB3] font-mono text-[10px] mt-2 space-y-1">
 <p>蓝方: WASD移动/转向, 空格开火</p>
 <p>橙方: IJKL移动/转向, 回车开火</p>
 </div>
 )}
 </div>
 </div>

 <div className="absolute bottom-4 text-[#d4d4d4] font-mono text-[13px] space-y-1 text-center">
 <p>当前版本 v1.0.0</p> 
 <p>主办单位 电工院科技创新创业协会</p> 
  <a href="https://simba-robotics.com" target="_blank" rel="noopener noreferrer" className="hover:text-[#00F0FF] transition-colors flex items-center gap-1">
 <Globe className="w-3 h-3" />Simba R. 602 实验室技术支持
 </a>
 <div className="flex items-center justify-center gap-4 text-[13px] text-[#d4d4d4]">
 <a href="https://github.com/HelixCopex/link-combat" target="_blank" rel="noopener noreferrer" className="hover:text-[#00F0FF] transition-colors flex items-center gap-1">
 <Github className="w-3 h-3" /> 源码仓库
 </a>
 </div>
 </div>
 </div>
 );
 }

  // SERIAL_CONFIG phase
  if (phase === 'SERIAL_CONFIG') {
    return (
      <SerialConfig
        serial1={serial1}
        serial2={serial2}
        onStartMatch={() => setPhase('SETUP_MATCH')}
        onBack={() => setPhase('MENU')}
        keyboardControls={keyboardControls}
        onToggleKeyboard={handleToggleKeyboard}
      />
    );
  }

 // SETUP_MATCH phase
 if (phase === 'SETUP_MATCH') {
 return (
 <div className="w-screen h-screen flex flex-col items-center justify-center relative overflow-hidden">
 <CyberParticles />
 <div className="absolute inset-0 bg-[#0A0E14]/70" />
 
 <div className="relative z-10 w-full max-w-2xl px-6 animate-fade-in-up">
 <div className="flex items-center justify-between mb-6">
 <button onClick={() => setPhase('SERIAL_CONFIG')} className="text-[#00F0FF] hover:text-white transition-colors font-mono text-sm">
 &lt; 返回
 </button>
 <h2 className="text-xl font-bold text-white font-mono tracking-wider">
 <Settings className="inline w-5 h-5 mr-2 text-[#00F0FF]" />
 赛前准备
 </h2>
 <div className="w-16" />
 </div>

 {/* Level Selection */}
 <div className="border p-4 mb-6" style={{ borderColor: '#1A2639', backgroundColor: 'rgba(19, 27, 38, 0.95)' }}>
 <h3 className="text-[#00F0FF] font-mono text-sm font-bold mb-3">选择竞技场</h3>
 <div className="grid grid-cols-4 gap-2">
 {levels.map((level) => (
 <button
 key={level.id}
 onClick={() => setSelectedLevel(level)}
 className={`p-2 border text-center transition-all duration-200 ${
 selectedLevel.id === level.id
 ? 'border-[#00F0FF] bg-[#00F0FF]/10'
 : 'border-[#1A2639] hover:border-[#8A9BB3]'
 }`}
 >
 <div className="text-white font-mono text-xs font-bold">LV.{level.id}</div>
 <div className="text-[#8A9BB3] font-mono text-[10px] mt-1">{level.name}</div>
 </button>
 ))}
 </div>
 <div className="mt-3 text-[#8A9BB3] font-mono text-xs">
 已选择: <span className="text-[#00F0FF]">LV.{selectedLevel.id} {selectedLevel.name}</span>
 <span className="mx-2">|</span>
 地图大小: {selectedLevel.size}x{selectedLevel.size}
 <span className="mx-2">|</span>
 弹丸规则: {selectedLevel.bounceRule === 'standard' ? '标准反弹' : selectedLevel.bounceRule === 'ricochet' ? '疯狂弹射' : '一触即碎'}
 </div>
 </div>

 {/* Connection Status */}
 <div className="border p-4 mb-6" style={{ borderColor: '#1A2639', backgroundColor: 'rgba(19, 27, 38, 0.95)' }}>
 <h3 className="text-[#00F0FF] font-mono text-sm font-bold mb-3">连接状态</h3>
 <div className="grid grid-cols-2 gap-4">
 <div className="flex items-center gap-2">
 <div className="w-2 h-2" style={{ backgroundColor: serial1.connected ? '#00FF88' : '#FF003C' }} />
 <span className="text-[#008CFF] font-mono text-xs">蓝方</span>
 <span className="text-[#8A9BB3] font-mono text-xs">{serial1.connected ? '已连接' : '未连接'}</span>
 </div>
 <div className="flex items-center gap-2">
 <div className="w-2 h-2" style={{ backgroundColor: serial2.connected ? '#00FF88' : '#FF003C' }} />
 <span className="text-[#FF6A00] font-mono text-xs">橙方</span>
 <span className="text-[#8A9BB3] font-mono text-xs">{serial2.connected ? '已连接' : '未连接'}</span>
 </div>
 </div>
 </div>

 {/* Keyboard Controls Toggle */}
 <div className="border p-4 mb-6" style={{ borderColor: '#1A2639', backgroundColor: 'rgba(19, 27, 38, 0.95)' }}>
 <div className="flex items-center justify-between">
 <div>
 <h3 className="text-[#00F0FF] font-mono text-sm font-bold">键盘调试模式</h3>
 <p className="text-[#8A9BB3] font-mono text-xs mt-1">
 未连接串口时可使用键盘进行本地调试对战
 </p>
 </div>
 <button
 onClick={handleToggleKeyboard}
 className={`px-4 py-2 font-mono text-xs border transition-all ${
 keyboardControls 
 ? 'border-[#00FF88] text-[#00FF88] bg-[#00FF88]/10' 
 : 'border-[#1A2639] text-[#8A9BB3]'
 }`}
 >
 {keyboardControls ? '已启用' : '已禁用'}
 </button>
 </div>
 {keyboardControls && (
 <div className="mt-3 text-[#8A9BB3] font-mono text-[10px] space-y-1 border-t pt-2" style={{ borderColor: '#1A2639' }}>
 <p>蓝方: W前进 S后退 A左转 D右转 空格开火</p>
 <p>橙方: I前进 K后退 J左转 L右转 回车开火</p>
 </div>
 )}
 </div>

 {/* Start Button */}
 <div className="flex justify-center">
 <Button
 onClick={handleStartMatch}
 className="px-12 py-6 text-lg font-mono font-bold tracking-wider bg-[#00FF88] hover:bg-[#00FF88]/80 text-[#0A0E14] shadow-[0_0_20px_rgba(0,255,136,0.4)]"
 >
 <Play className="w-5 h-5 mr-2" /> 开始比赛
 </Button>
 </div>
 </div>
 </div>
 );
 }

 // COUNTDOWN, PLAYING, MATCH_END phases
 return (
 <div className="w-screen h-screen flex flex-col overflow-hidden" style={{ backgroundColor: '#0A0E14' }}>
 {/* Top Bar */}
 <div className="flex items-center justify-between px-4 py-2 border-b" style={{ borderColor: '#1A2639', backgroundColor: '#131B26' }}>
 <div className="flex items-center gap-4">
 <span className="text-[#00F0FF] font-mono text-xs font-bold">
 <Cpu className="w-3 h-3 inline mr-1" />
 串口竞技场
 </span>
 <span className="text-[#8A9BB3] font-mono text-[10px]">
 LV.{selectedLevel.id} {selectedLevel.name}
 </span>
 </div>
 <div className="flex items-center gap-2">
 {phase === 'PLAYING' && (
 <button
 onClick={handlePause}
 className="flex items-center gap-1 px-3 py-1 border border-[#1A2639] text-[#8A9BB3] hover:text-white hover:border-[#00F0FF] font-mono text-xs transition-all"
 >
 {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
 {isPaused ? '继续' : '暂停'}
 </button>
 )}
 <button
 onClick={() => setShowDataPanel(!showDataPanel)}
 className={`flex items-center gap-1 px-3 py-1 border font-mono text-xs transition-all ${
 showDataPanel ? 'border-[#00F0FF] text-[#00F0FF]' : 'border-[#1A2639] text-[#8A9BB3] hover:text-white'
 }`}
 >
 <Activity className="w-3 h-3" />
 数据面板
 </button>
 <button
 onClick={handleRestart}
 className="flex items-center gap-1 px-3 py-1 border border-[#1A2639] text-[#8A9BB3] hover:text-[#FF003C] hover:border-[#FF003C] font-mono text-xs transition-all"
 >
 <RotateCcw className="w-3 h-3" />
 重置
 </button>
 </div>
 </div>

 {/* Main Content */}
 <div className="flex-1 flex overflow-hidden">
 {/* Left Data Panel */}
 {showDataPanel && (
 <DataPanel serial1={serial1} serial2={serial2} engineState={engine.state} side="left" />
 )}

 {/* Game Area */}
 <div className="flex-1 relative flex items-center justify-center" style={{ backgroundColor: '#0A0E14' }}>
 {engine.state && <GameCanvas engineState={engine.state} level={selectedLevel} />}
 {engine.state && <GameHUD engineState={engine.state} level={selectedLevel} />}

 {/* Countdown Overlay */}
 {phase === 'COUNTDOWN' && (
 <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ backgroundColor: 'rgba(10, 14, 20, 0.7)' }}>
 <div className="text-center">
 <div className="text-[#00F0FF] font-mono text-sm mb-4 tracking-widest">比赛即将开始</div>
 <div
 className="text-8xl font-bold font-mono"
 style={{
 color: countdown <= 1 ? '#00FF88' : '#00F0FF',
 textShadow: `0 0 30px ${countdown <= 1 ? 'rgba(0, 255, 136, 0.8)' : 'rgba(0, 240, 255, 0.8)'}`,
 }}
 >
 {countdown}
 </div>
 </div>
 </div>
 )}

 {/* Pause Overlay */}
 {isPaused && phase === 'PLAYING' && (
 <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ backgroundColor: 'rgba(10, 14, 20, 0.85)' }}>
 <div className="text-center">
 <Pause className="w-12 h-12 text-[#00F0FF] mx-auto mb-4" />
 <h2 className="text-3xl font-bold text-white font-mono tracking-wider mb-6">暂停</h2>
 <Button
 onClick={handlePause}
 className="px-8 py-3 font-mono bg-[#00F0FF] hover:bg-[#00F0FF]/80 text-[#0A0E14]"
 >
 <Play className="w-4 h-4 mr-2" /> 继续比赛
 </Button>
 </div>
 </div>
 )}

 {/* Match End Overlay */}
 {phase === 'MATCH_END' && matchResult && (
 <MatchResult
 stats={matchResult}
 onRestart={handleRestart}
 onHome={() => setPhase('MENU')}
 />
 )}
 </div>

 {/* Right Data Panel */}
 {showDataPanel && (
 <DataPanel serial1={serial1} serial2={serial2} engineState={engine.state} side="right" />
 )}
 </div>
 </div>
 );
}
