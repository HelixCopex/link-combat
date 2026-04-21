// Web Serial API type declarations

interface SerialPort {
 readable: ReadableStream | null;
 writable: WritableStream | null;
 open(options: SerialOptions): Promise<void>;
 close(): Promise<void>;
}

interface SerialOptions {
 baudRate: number;
 dataBits?: 7 | 8;
 stopBits?: 1 | 2;
 parity?: 'none' | 'even' | 'odd';
 bufferSize?: number;
 flowControl?: 'none' | 'hardware';
}

interface Navigator {
 serial?: {
 requestPort(): Promise<SerialPort>;
 getPorts(): Promise<SerialPort[]>;
 };
}
