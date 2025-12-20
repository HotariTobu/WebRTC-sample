// Centralized logging utility with log levels and prefixes

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'none';

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  none: 4,
};

// Default log level - can be configured via environment or runtime
let currentLogLevel: LogLevel =
  (import.meta.env.VITE_LOG_LEVEL as LogLevel) || 'debug';

/**
 * Set the global log level.
 */
export function setLogLevel(level: LogLevel): void {
  currentLogLevel = level;
}

/**
 * Get the current log level.
 */
export function getLogLevel(): LogLevel {
  return currentLogLevel;
}

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[currentLogLevel];
}

function formatMessage(prefix: string, message: string): string {
  return `[${prefix}] ${message}`;
}

/**
 * Logger interface for a specific module/context.
 */
export interface Logger {
  debug: (message: string, ...args: unknown[]) => void;
  info: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
  error: (message: string, ...args: unknown[]) => void;
}

/**
 * Create a logger instance with a specific prefix.
 * @param prefix - The prefix to use for all log messages
 */
export function createLogger(prefix: string): Logger {
  return {
    debug: (message: string, ...args: unknown[]) => {
      if (shouldLog('debug')) {
        console.log(formatMessage(prefix, message), ...args);
      }
    },
    info: (message: string, ...args: unknown[]) => {
      if (shouldLog('info')) {
        console.log(formatMessage(prefix, message), ...args);
      }
    },
    warn: (message: string, ...args: unknown[]) => {
      if (shouldLog('warn')) {
        console.warn(formatMessage(prefix, message), ...args);
      }
    },
    error: (message: string, ...args: unknown[]) => {
      if (shouldLog('error')) {
        console.error(formatMessage(prefix, message), ...args);
      }
    },
  };
}

// Pre-configured loggers for common modules
export const loggers = {
  signaling: createLogger('Signaling'),
  peerConnection: createLogger('PeerConnection'),
  perfectNegotiation: createLogger('PerfectNegotiation'),
  dataChannel: createLogger('DataChannel'),
  media: createLogger('Media'),
  trackUtils: createLogger('TrackUtils'),
  iceUtils: createLogger('IceUtils'),
  callPeer: createLogger('CallPeer'),
  answerCall: createLogger('AnswerCall'),
  negotiation: createLogger('Negotiation'),
  manualSignaling: createLogger('ManualSignaling'),
  context: createLogger('Context'),
  clipboard: createLogger('Clipboard'),
  ui: createLogger('UI'),
};
