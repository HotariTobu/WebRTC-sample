// Connection-related types

export type ConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error';

export type PeerState = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

export interface ConnectionInfo {
  localPeerId: string;
  remotePeerId: string | null;
  connectionState: ConnectionState;
  peerState: PeerState;
}
