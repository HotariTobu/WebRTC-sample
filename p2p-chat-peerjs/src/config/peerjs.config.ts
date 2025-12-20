import type { PeerOptions } from 'peerjs';

// PeerServer configuration - uses Vite proxy (same origin)
export const PEER_SERVER_CONFIG: Partial<PeerOptions> = {
  host: '/', // Same origin - Vite proxies to PeerServer
  path: '/peerjs',
  debug: 2, // 0: no logs, 1: errors, 2: errors + warnings, 3: all
};

// Get the current host for dynamic configuration
export function getPeerServerConfig(): Partial<PeerOptions> {
  const isSecure = window.location.protocol === 'https:';

  return {
    host: window.location.hostname,
    port: Number(window.location.port) || (isSecure ? 443 : 80),
    path: '/peerjs',
    secure: isSecure,
    debug: 2,
  };
}

// ICE server configuration (STUN/TURN)
export const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

// Full PeerJS configuration with ICE servers
export function getFullPeerConfig(): Partial<PeerOptions> {
  return {
    ...getPeerServerConfig(),
    config: {
      iceServers: ICE_SERVERS,
    },
  };
}
