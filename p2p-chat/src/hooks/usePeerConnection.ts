import { useCallback, useEffect, useRef, useState } from 'react';
import { getRTCConfiguration, type WebRTCConfig } from '@/config';
import type { ConnectionState } from '@/types/signaling';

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
  const [connectionState, setConnectionState] = useState<ConnectionState>('new');
  const [iceGatheringState, setIceGatheringState] =
    useState<RTCIceGatheringState>('new');
  const [signalingState, setSignalingState] =
    useState<RTCSignalingState>('stable');

  // Keep refs for callbacks to avoid stale closures
  const onTrackRef = useRef(onTrack);
  const onDataChannelRef = useRef(onDataChannel);
  const onIceCandidateRef = useRef(onIceCandidate);
  const onNegotiationNeededRef = useRef(onNegotiationNeeded);
  const onConnectionStateChangeRef = useRef(onConnectionStateChange);

  useEffect(() => {
    onTrackRef.current = onTrack;
  }, [onTrack]);
  useEffect(() => {
    onDataChannelRef.current = onDataChannel;
  }, [onDataChannel]);
  useEffect(() => {
    onIceCandidateRef.current = onIceCandidate;
  }, [onIceCandidate]);
  useEffect(() => {
    onNegotiationNeededRef.current = onNegotiationNeeded;
  }, [onNegotiationNeeded]);
  useEffect(() => {
    onConnectionStateChangeRef.current = onConnectionStateChange;
  }, [onConnectionStateChange]);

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
    const pc = new RTCPeerConnection(rtcConfig);
    pcRef.current = pc;

    // Connection state change handler
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'closed') return;
      const state = pc.connectionState as ConnectionState;
      setConnectionState(state);
      onConnectionStateChangeRef.current?.(state);
    };

    // ICE gathering state change handler
    pc.onicegatheringstatechange = () => {
      if (pc.connectionState === 'closed') return;
      setIceGatheringState(pc.iceGatheringState);
    };

    // Signaling state change handler
    pc.onsignalingstatechange = () => {
      if (pc.signalingState === 'closed') return;
      setSignalingState(pc.signalingState);
    };

    // ICE candidate handler
    pc.onicecandidate = (event) => {
      if (pc.connectionState === 'closed') return;
      onIceCandidateRef.current?.(event.candidate);
    };

    // Track handler (for receiving remote media)
    pc.ontrack = (event) => {
      if (pc.connectionState === 'closed') return;
      onTrackRef.current?.(event);
    };

    // Data channel handler (for receiving data channels)
    pc.ondatachannel = (event) => {
      if (pc.connectionState === 'closed') return;
      onDataChannelRef.current?.(event);
    };

    // Negotiation needed handler
    pc.onnegotiationneeded = () => {
      if (pc.signalingState === 'closed') return;
      onNegotiationNeededRef.current?.();
    };

    // ICE connection state change handler
    pc.oniceconnectionstatechange = () => {
      console.log('ICE connection state:', pc.iceConnectionState);
    };

    setConnectionState('new');
    setIceGatheringState('new');
    setSignalingState('stable');

    return pc;
  }, [config, clearEventHandlers]);

  const closeConnection = useCallback(() => {
    if (pcRef.current) {
      clearEventHandlers(pcRef.current);
      pcRef.current.close();
      pcRef.current = null;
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
    pc: pcRef.current,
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
