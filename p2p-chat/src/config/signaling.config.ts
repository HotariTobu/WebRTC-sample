// Signaling configuration

export interface SignalingConfig {
  serverUrl?: string;
  reconnectAttempts?: number;
  reconnectDelay?: number;
}

export const defaultSignalingConfig: SignalingConfig = {
  serverUrl: undefined, // Auto-detect from window.location
  reconnectAttempts: 3,
  reconnectDelay: 1000,
};

export function getSignalingServerUrl(config?: SignalingConfig): string {
  if (config?.serverUrl) {
    return config.serverUrl;
  }

  if (typeof window === 'undefined') {
    return 'ws://localhost:3001/ws';
  }

  // Use Vite proxy - connect to same origin with /ws path
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}
