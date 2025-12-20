import { useCallback, useEffect, useRef, useState } from 'react';
import { getRTCConfiguration, type WebRTCConfig } from '@/config';
import type { ConnectionState } from '@/types/signaling';
import { useLatestRef } from './useLatestRef';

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

  // Helper to clear all event handlers from a PC
  const clearEventHandlers = useCallback((pc: RTCPeerConnection) => {
    pc.onconnectionstatechange = null;
    pc.onicegatheringstatechange = null;
    pc.onsignalingstatechange = null;
    pc.onicecandidate = null;
    pc.ontrack = null;
    pc.ondatachannel = null;
    pc.onnegotiationneeded = null;
    pc.oniceconnectionstatechange = null;
  }, []);

  const createConnection = useCallback(() => {
    // Close existing connection if any
    if (pcRef.current) {
      clearEventHandlers(pcRef.current);
      pcRef.current.close();
    }

    const rtcConfig = getRTCConfiguration(config);
    const newPc = new RTCPeerConnection(rtcConfig);
    pcRef.current = newPc;
    setPc(newPc);

    // Connection state change handler
    newPc.onconnectionstatechange = () => {
      if (newPc.connectionState === 'closed') return;
      const state = newPc.connectionState as ConnectionState;
      setConnectionState(state);
      onConnectionStateChangeRef.current?.(state);
    };

    // ICE gathering state change handler
    newPc.onicegatheringstatechange = () => {
      if (newPc.connectionState === 'closed') return;
      setIceGatheringState(newPc.iceGatheringState);
    };

    // Signaling state change handler
    newPc.onsignalingstatechange = () => {
      if (newPc.signalingState === 'closed') return;
      setSignalingState(newPc.signalingState);
    };

    // ICE candidate handler
    newPc.onicecandidate = (event) => {
      if (newPc.connectionState === 'closed') return;
      onIceCandidateRef.current?.(event.candidate);
    };

    // Track handler (for receiving remote media)
    newPc.ontrack = (event) => {
      if (newPc.connectionState === 'closed') return;
      onTrackRef.current?.(event);
    };

    // Data channel handler (for receiving data channels)
    newPc.ondatachannel = (event) => {
      if (newPc.connectionState === 'closed') return;
      onDataChannelRef.current?.(event);
    };

    // Negotiation needed handler
    newPc.onnegotiationneeded = () => {
      if (newPc.signalingState === 'closed') return;
      onNegotiationNeededRef.current?.();
    };

    // ICE connection state change handler
    newPc.oniceconnectionstatechange = () => {
      console.log('ICE connection state:', newPc.iceConnectionState);
    };

    setConnectionState('new');
    setIceGatheringState('new');
    setSignalingState('stable');

    return newPc;
  }, [config, clearEventHandlers, onConnectionStateChangeRef, onDataChannelRef, onIceCandidateRef, onNegotiationNeededRef, onTrackRef]);

  const closeConnection = useCallback(() => {
    if (pcRef.current) {
      clearEventHandlers(pcRef.current);
      pcRef.current.close();
      pcRef.current = null;
      setPc(null);
      setConnectionState('closed');
      setIceGatheringState('new');
      setSignalingState('stable');
    }
  }, [clearEventHandlers]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pcRef.current) {
        clearEventHandlers(pcRef.current);
        pcRef.current.close();
        pcRef.current = null;
      }
    };
  }, [clearEventHandlers]);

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
