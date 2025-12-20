import { useCallback, useEffect, useRef, useState } from 'react';
import type { SignalingMessage } from '@/types/signaling';

interface UseSignalingOptions {
  serverUrl?: string;
  onMessage?: (message: SignalingMessage) => void;
  onPeerJoined?: (peerId: string) => void;
  onPeerLeft?: (peerId: string) => void;
  onError?: (error: string) => void;
}

interface UseSignalingReturn {
  isConnected: boolean;
  localPeerId: string | null;
  remotePeers: string[];
  connect: (peerId: string) => void;
  disconnect: () => void;
  sendOffer: (target: string, sdp: RTCSessionDescriptionInit) => void;
  sendAnswer: (target: string, sdp: RTCSessionDescriptionInit) => void;
  sendIceCandidate: (target: string, candidate: RTCIceCandidateInit) => void;
  sendHangUp: (target: string) => void;
}

function getDefaultServerUrl() {
  if (typeof window === 'undefined') {
    return 'ws://localhost:3001/ws';
  }
  // Use Vite proxy - connect to same origin with /ws path
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

export function useSignaling(options: UseSignalingOptions = {}): UseSignalingReturn {
  const {
    serverUrl = getDefaultServerUrl(),
    onMessage,
    onPeerJoined,
    onPeerLeft,
    onError,
  } = options;

  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [localPeerId, setLocalPeerId] = useState<string | null>(null);
  const [remotePeers, setRemotePeers] = useState<string[]>([]);

  // Keep refs for callbacks to avoid stale closures
  const onMessageRef = useRef(onMessage);
  const onPeerJoinedRef = useRef(onPeerJoined);
  const onPeerLeftRef = useRef(onPeerLeft);
  const onErrorRef = useRef(onError);

  useEffect(() => { onMessageRef.current = onMessage; }, [onMessage]);
  useEffect(() => { onPeerJoinedRef.current = onPeerJoined; }, [onPeerJoined]);
  useEffect(() => { onPeerLeftRef.current = onPeerLeft; }, [onPeerLeft]);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  // Send a message through WebSocket
  const send = useCallback((message: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  // Connect to the signaling server
  const connect = useCallback(
    (peerId: string) => {
      if (wsRef.current) {
        wsRef.current.close();
      }

      const ws = new WebSocket(serverUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('Connected to signaling server');
        // Register with the server
        ws.send(JSON.stringify({ type: 'register', peerId }));
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as SignalingMessage;

          switch (message.type) {
            case 'registered':
              setIsConnected(true);
              setLocalPeerId(message.peerId);
              setRemotePeers(message.peers);
              break;

            case 'user-joined':
              setRemotePeers((prev) => [...prev, message.peerId]);
              onPeerJoinedRef.current?.(message.peerId);
              break;

            case 'user-left':
              setRemotePeers((prev) => prev.filter((id) => id !== message.peerId));
              onPeerLeftRef.current?.(message.peerId);
              break;

            case 'error':
              onErrorRef.current?.(message.message);
              break;

            default:
              onMessageRef.current?.(message);
          }
        } catch (err) {
          console.error('Failed to parse signaling message:', err);
        }
      };

      ws.onerror = () => {
        onErrorRef.current?.('WebSocket connection error');
      };

      ws.onclose = () => {
        console.log('Disconnected from signaling server');
        setIsConnected(false);
        setLocalPeerId(null);
        setRemotePeers([]);
      };
    },
    [serverUrl]
  );

  // Disconnect from the signaling server
  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  // Send video offer
  const sendOffer = useCallback(
    (target: string, sdp: RTCSessionDescriptionInit) => {
      send({ type: 'video-offer', target, sdp });
    },
    [send]
  );

  // Send video answer
  const sendAnswer = useCallback(
    (target: string, sdp: RTCSessionDescriptionInit) => {
      send({ type: 'video-answer', target, sdp });
    },
    [send]
  );

  // Send ICE candidate
  const sendIceCandidate = useCallback(
    (target: string, candidate: RTCIceCandidateInit) => {
      send({ type: 'new-ice-candidate', target, candidate });
    },
    [send]
  );

  // Send hang up
  const sendHangUp = useCallback(
    (target: string) => {
      send({ type: 'hang-up', target });
    },
    [send]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return {
    isConnected,
    localPeerId,
    remotePeers,
    connect,
    disconnect,
    sendOffer,
    sendAnswer,
    sendIceCandidate,
    sendHangUp,
  };
}
