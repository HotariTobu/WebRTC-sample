import { useCallback, useEffect, useRef, useState } from 'react';
import { getRTCConfiguration, type WebRTCConfig } from '@/config';
import type { ConnectionState } from '@/types/signaling';
import { useLatestRef } from './useLatestRef';
import {
  clearAllEventHandlers,
  setupPeerConnectionHandlers,
  loggers,
} from '@/utils';

const log = loggers.peerConnection;

interface UsePeerConnectionOptions {
  config?: Partial<WebRTCConfig>;
  onTrack?: (event: RTCTrackEvent) => void;
  onDataChannel?: (event: RTCDataChannelEvent) => void;
  onIceCandidate?: (candidate: RTCIceCandidate | null) => void;
  onNegotiationNeeded?: () => void;
  onConnectionStateChange?: (state: ConnectionState) => void;
}

interface UsePeerConnectionReturn {
  pc: RTCPeerConnection | null;
  getPc: () => RTCPeerConnection | null;
  connectionState: ConnectionState;
  iceGatheringState: RTCIceGatheringState;
  signalingState: RTCSignalingState;
  createConnection: () => RTCPeerConnection;
  closeConnection: () => void;
  isConnected: boolean;
}

export function usePeerConnection(
  options: UsePeerConnectionOptions = {}
): UsePeerConnectionReturn {
  const {
    config,
    onTrack,
    onDataChannel,
    onIceCandidate,
    onNegotiationNeeded,
    onConnectionStateChange,
  } = options;

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const [pc, setPc] = useState<RTCPeerConnection | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('new');
  const [iceGatheringState, setIceGatheringState] =
    useState<RTCIceGatheringState>('new');
  const [signalingState, setSignalingState] =
    useState<RTCSignalingState>('stable');

  // Keep refs for callbacks to avoid stale closures
  const onTrackRef = useLatestRef(onTrack);
  const onDataChannelRef = useLatestRef(onDataChannel);
  const onIceCandidateRef = useLatestRef(onIceCandidate);
  const onNegotiationNeededRef = useLatestRef(onNegotiationNeeded);
  const onConnectionStateChangeRef = useLatestRef(onConnectionStateChange);

  const createConnection = useCallback(() => {
    // Close existing connection if any
    if (pcRef.current) {
      clearAllEventHandlers(pcRef.current);
      pcRef.current.close();
    }

    const rtcConfig = getRTCConfiguration(config);
    const newPc = new RTCPeerConnection(rtcConfig);
    pcRef.current = newPc;
    setPc(newPc);

    // Set up all event handlers using the utility
    setupPeerConnectionHandlers(newPc, {
      onConnectionStateChange: (state) => {
        setConnectionState(state as ConnectionState);
        onConnectionStateChangeRef.current?.(state as ConnectionState);
      },
      onIceGatheringStateChange: (state) => {
        setIceGatheringState(state);
      },
      onSignalingStateChange: (state) => {
        setSignalingState(state);
      },
      onIceCandidate: (candidate) => {
        onIceCandidateRef.current?.(candidate);
      },
      onTrack: (event) => {
        onTrackRef.current?.(event);
      },
      onDataChannel: (event) => {
        onDataChannelRef.current?.(event);
      },
      onNegotiationNeeded: () => {
        onNegotiationNeededRef.current?.();
      },
      onIceConnectionStateChange: (state) => {
        log.debug('ICE connection state:', state);
      },
    });

    setConnectionState('new');
    setIceGatheringState('new');
    setSignalingState('stable');

    return newPc;
  }, [config, onConnectionStateChangeRef, onDataChannelRef, onIceCandidateRef, onNegotiationNeededRef, onTrackRef]);

  const closeConnection = useCallback(() => {
    if (pcRef.current) {
      clearAllEventHandlers(pcRef.current);
      pcRef.current.close();
      pcRef.current = null;
      setPc(null);
      setConnectionState('closed');
      setIceGatheringState('new');
      setSignalingState('stable');
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pcRef.current) {
        clearAllEventHandlers(pcRef.current);
        pcRef.current.close();
        pcRef.current = null;
      }
    };
  }, []);

  // Getter function that always returns the current PC from the ref
  const getPc = useCallback(() => pcRef.current, []);

  return {
    pc,
    getPc,
    connectionState,
    iceGatheringState,
    signalingState,
    createConnection,
    closeConnection,
    isConnected: connectionState === 'connected',
  };
}

// Re-export with old name for backward compatibility
export { usePeerConnection as useWebRTC };
