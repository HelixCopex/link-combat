import { useState, useRef, useCallback, useEffect } from 'react';
import type { SerialConfig, SerialLogEntry, ControlCommand } from '@/types/game';

interface SerialPortState {
  connected: boolean;
  port: SerialPort | null;
  config: SerialConfig;
  logs: SerialLogEntry[];
  lastCommand: ControlCommand | null;
  bytesSent: number;
  bytesReceived: number;
  packetsSent: number;
  packetsReceived: number;
}

const defaultConfig: SerialConfig = {
  portName: '',
  baudRate: 115200,
  dataBits: 8,
  stopBits: 1,
  parity: 'none',
};

const createEmptyState = (): SerialPortState => ({
  connected: false,
  port: null,
  config: { ...defaultConfig },
  logs: [],
  lastCommand: null,
  bytesSent: 0,
  bytesReceived: 0,
  packetsSent: 0,
  packetsReceived: 0,
});

export function useSerial(playerNumber: number) {
  const [state, setState] = useState<SerialPortState>(createEmptyState);
  const readerRef = useRef<ReadableStreamDefaultReader | null>(null);
  const readLoopRef = useRef<boolean>(false);
  const readingClosedRef = useRef<Promise<void> | null>(null);
  const bufferRef = useRef<string>('');
  const portRef = useRef<SerialPort | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const gameDataIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isSupported = typeof navigator !== 'undefined' && 'serial' in navigator;

  const addLog = useCallback((direction: 'send' | 'recv', data: string) => {
    setState(prev => {
      const newLogs: SerialLogEntry[] = [
        ...prev.logs,
        {
          timestamp: Date.now(),
          direction,
          player: playerNumber,
          data: data.length > 200 ? data.slice(0, 200) + '...' : data,
        },
      ];
      if (newLogs.length > 500) newLogs.shift();
      return {
        ...prev,
        logs: newLogs,
        bytesSent: direction === 'send' ? prev.bytesSent + data.length : prev.bytesSent,
        bytesReceived: direction === 'recv' ? prev.bytesReceived + data.length : prev.bytesReceived,
        packetsSent: direction === 'send' ? prev.packetsSent + 1 : prev.packetsSent,
        packetsReceived: direction === 'recv' ? prev.packetsReceived + 1 : prev.packetsReceived,
      };
    });
  }, [playerNumber]);

  const parseCommand = useCallback((jsonStr: string): ControlCommand | null => {
    try {
      const data = JSON.parse(jsonStr);
      return {
        mv: typeof data.mv === 'number' ? Math.max(-1, Math.min(1, data.mv)) : 0,
        rt: typeof data.rt === 'number' ? Math.max(-1, Math.min(1, data.rt)) : 0,
        fr: data.fr === 1 ? 1 : 0,
      };
    } catch {
      return null;
    }
  }, []);

  const connect = useCallback(async (config?: Partial<SerialConfig>) => {
    if (!isSupported) {
      throw new Error('仔！细！看！下！面！这！句！话！');
    }

    try {
      const port = await navigator.serial!.requestPort();
      const baudRate = config?.baudRate || state.config.baudRate;

      await port.open({
        baudRate,
        dataBits: (config?.dataBits || state.config.dataBits) as 7 | 8,
        stopBits: (config?.stopBits || state.config.stopBits) as 1 | 2,
        parity: (config?.parity || state.config.parity) as 'none' | 'even' | 'odd',
      });

      portRef.current = port;

      setState(prev => ({
        ...prev,
        connected: true,
        port,
        config: { ...prev.config, ...config },
      }));

      // Start read loop
      readLoopRef.current = true;
      bufferRef.current = '';

      const readLoop = async () => {
        if (!port.readable) return;
        const reader = port.readable.getReader();
        readerRef.current = reader;

        try {
          while (readLoopRef.current) {
            const { value, done } = await reader.read();
            if (done) break;

            const text = new TextDecoder().decode(value);
            bufferRef.current += text;

            // Process complete lines
            let newlineIndex;
            while ((newlineIndex = bufferRef.current.indexOf('\n')) !== -1) {
              const line = bufferRef.current.slice(0, newlineIndex).trim();
              bufferRef.current = bufferRef.current.slice(newlineIndex + 1);

              if (line) {
                addLog('recv', line);
                const cmd = parseCommand(line);
                if (cmd) {
                  setState(prev => ({ ...prev, lastCommand: cmd }));
                }
              }
            }
          }
        } catch (err) {
          console.error('Serial read error:', err);
        } finally {
          reader.releaseLock();
        }
      };

      readingClosedRef.current = readLoop();

      return true;
    } catch (err) {
      console.error('Failed to connect:', err);
      throw err;
    }
  }, [isSupported, state.config, addLog, parseCommand]);

  const disconnect = useCallback(async () => {
    readLoopRef.current = false;

    // Stop PING loop
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }

    // Cancel reader first
    if (readerRef.current) {
      try { await readerRef.current.cancel(); } catch { /* ignore */ }
      readerRef.current = null;
    }

    // Wait for read loop to finish
    if (readingClosedRef.current) {
      try { await readingClosedRef.current; } catch { /* ignore */ }
      readingClosedRef.current = null;
    }

    // Close port
    if (portRef.current) {
      try { await portRef.current.close(); } catch { /* ignore */ }
      portRef.current = null;
    }

    setState(prev => ({ ...prev, connected: false, port: null }));
  }, []);

  const startPing = useCallback(() => {
    if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
    pingIntervalRef.current = setInterval(async () => {
      if (!portRef.current || !portRef.current.writable) return;
      try {
        const writer = portRef.current.writable.getWriter();
        const encoder = new TextEncoder();
        await writer.write(encoder.encode('PING\n'));
        writer.releaseLock();
        addLog('send', 'PING');
      } catch (err) {
        console.error('PING send error:', err);
      }
    }, 500);
  }, [addLog]);

  const stopPing = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
  }, []);

  const startGameDataLoop = useCallback((getData: () => object) => {
    if (gameDataIntervalRef.current) clearInterval(gameDataIntervalRef.current);
    gameDataIntervalRef.current = setInterval(async () => {
      if (!portRef.current || !portRef.current.writable) return;
      try {
        const data = getData();
        const jsonStr = JSON.stringify(data) + '\n';
        const encoder = new TextEncoder();
        const writer = portRef.current.writable.getWriter();
        await writer.write(encoder.encode(jsonStr));
        writer.releaseLock();
        addLog('send', jsonStr.trim());
      } catch (err) {
        console.error('Game data send error:', err);
      }
    }, 100);
  }, [addLog]);

  const stopGameDataLoop = useCallback(() => {
    if (gameDataIntervalRef.current) {
      clearInterval(gameDataIntervalRef.current);
      gameDataIntervalRef.current = null;
    }
  }, []);

  const sendData = useCallback(async (data: object) => {
    if (!portRef.current || !portRef.current.writable) return false;

    try {
      const writer = portRef.current.writable.getWriter();
      const jsonStr = JSON.stringify(data) + '\n';
      const encoder = new TextEncoder();
      await writer.write(encoder.encode(jsonStr));
      writer.releaseLock();
      addLog('send', jsonStr.trim());
      return true;
    } catch (err) {
      console.error('Send error:', err);
      return false;
    }
  }, [addLog]);

  const clearLogs = useCallback(() => {
    setState(prev => ({ ...prev, logs: [] }));
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      readLoopRef.current = false;
      if (readerRef.current) {
        try { readerRef.current.cancel(); } catch { /* ignore */ }
      }
      if (portRef.current) {
        try { portRef.current.close(); } catch { /* ignore */ }
      }
    };
  }, []);

  return {
    isSupported,
    connected: state.connected,
    port: state.port,
    config: state.config,
    logs: state.logs,
    lastCommand: state.lastCommand,
    bytesSent: state.bytesSent,
    bytesReceived: state.bytesReceived,
    packetsSent: state.packetsSent,
    packetsReceived: state.packetsReceived,
    connect,
    disconnect,
    startPing,
    stopPing,
    startGameDataLoop,
    stopGameDataLoop,
    sendData,
    clearLogs,
  };
}

export type UseSerialReturn = ReturnType<typeof useSerial>;
