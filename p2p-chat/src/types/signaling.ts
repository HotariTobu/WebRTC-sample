// Signaling message types for WebSocket communication

export type SignalingMessage =
  | RegisterMessage
  | RegisteredMessage
  | UserJoinedMessage
  | UserLeftMessage
  | VideoOfferMessage
  | VideoAnswerMessage
  | NewIceCandidateMessage
  | HangUpMessage
  | ErrorMessage;

export interface RegisterMessage {
  type: 'register';
  peerId: string;
}

export interface RegisteredMessage {
  type: 'registered';
  peerId: string;
  peers: string[];
}

export interface UserJoinedMessage {
  type: 'user-joined';
  peerId: string;
}

export interface UserLeftMessage {
  type: 'user-left';
  peerId: string;
}

export interface VideoOfferMessage {
  type: 'video-offer';
  from: string;
  target: string;
  sdp: RTCSessionDescriptionInit;
}

export interface VideoAnswerMessage {
  type: 'video-answer';
  from: string;
  target: string;
  sdp: RTCSessionDescriptionInit;
}

export interface NewIceCandidateMessage {
  type: 'new-ice-candidate';
  from: string;
  target: string;
  candidate: RTCIceCandidateInit;
}

export interface HangUpMessage {
  type: 'hang-up';
  from: string;
  target: string;
}

export interface ErrorMessage {
  type: 'error';
  message: string;
}

// Chat message type for data channel
export interface ChatMessage {
  id: string;
  sender: 'local' | 'remote';
  content: string;
  timestamp: number;
}

// Connection state types
export type ConnectionState =
  | 'new'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'failed'
  | 'closed';

export type SignalingMode = 'websocket' | 'manual';

// WebRTC configuration
export const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export const RTC_CONFIG: RTCConfiguration = {
  iceServers: ICE_SERVERS,
};
