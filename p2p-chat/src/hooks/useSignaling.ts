import { useCallback, useEffect, useRef, useState } from 'react';
import { getSignalingServerUrl } from '@/config';
import type { SignalingMessage } from '@/types/signaling';
import { loggers, parseSignalingMessage } from '@/utils';
import { useLatestRef } from './useLatestRef';

const log = loggers.signaling;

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
  error: string | null;
  clearError: () => void;
  connect: (peerId: string) => void;
  disconnect: () => void;
  sendOffer: (target: string, sdp: RTCSessionDescriptionInit) => void;
  sendAnswer: (target: string, sdp: RTCSessionDescriptionInit) => void;
  sendIceCandidate: (target: string, candidate: RTCIceCandidateInit) => void;
  sendHangUp: (target: string) => void;
}

export function useSignaling(options: UseSignalingOptions = {}): UseSignalingReturn {
  const {
    serverUrl = getSignalingServerUrl(),
    onMessage,
    onPeerJoined,
    onPeerLeft,
    onError,
  } = options;

  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [localPeerId, setLocalPeerId] = useState<string | null>(null);
  const [remotePeers, setRemotePeers] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Clear error state
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Keep refs for callbacks to avoid stale closures
  const onMessageRef = useLatestRef(onMessage);
  const onPeerJoinedRef = useLatestRef(onPeerJoined);
  const onPeerLeftRef = useLatestRef(onPeerLeft);
  const onErrorRef = useLatestRef(onError);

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
        log.info('Connected to signaling server');
        // Register with the server
        ws.send(JSON.stringify({ type: 'register', peerId }));
      };

      ws.onmessage = (event) => {
        const result = parseSignalingMessage(event.data);

        if (!result.success) {
          log.error('Failed to parse signaling message', result.error.message);
          return;
        }

        const message = result.data;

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
              setError(message.message);
              onErrorRef.current?.(message.message);
              break;

            default:
              onMessageRef.current?.(message);
          }
      };

      ws.onerror = () => {
        const errorMessage = 'WebSocket connection error';
        setError(errorMessage);
        onErrorRef.current?.(errorMessage);
      };

      ws.onclose = () => {
        log.info('Disconnected from signaling server');
        setIsConnected(false);
        setLocalPeerId(null);
        setRemotePeers([]);
      };
    },
    [serverUrl, onMessageRef, onPeerJoinedRef, onPeerLeftRef, onErrorRef]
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
    error,
    clearError,
    connect,
    disconnect,
    sendOffer,
    sendAnswer,
    sendIceCandidate,
    sendHangUp,
  };
}
