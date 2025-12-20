// RTCPeerConnection utility functions

/**
 * List of all RTCPeerConnection event handler properties.
 */
const PC_EVENT_HANDLERS = [
  'onconnectionstatechange',
  'onicegatheringstatechange',
  'onsignalingstatechange',
  'onicecandidate',
  'ontrack',
  'ondatachannel',
  'onnegotiationneeded',
  'oniceconnectionstatechange',
  'onicecandidateerror',
] as const;

/**
 * Clears all event handlers from a PeerConnection.
 */
export function clearAllEventHandlers(pc: RTCPeerConnection): void {
  PC_EVENT_HANDLERS.forEach((handler) => {
    (pc as unknown as Record<string, unknown>)[handler] = null;
  });
}

/**
 * Checks if a peer connection is in a closed state.
 */
export function isConnectionClosed(pc: RTCPeerConnection): boolean {
  return pc.connectionState === 'closed' || pc.signalingState === 'closed';
}

/**
 * Creates a guarded event handler that only executes if the connection is not closed.
 * @param pc - The RTCPeerConnection to check
 * @param handler - The handler to execute if connection is open
 * @param options - Configuration options
 */
export function createGuardedHandler<T extends (...args: unknown[]) => void>(
  pc: RTCPeerConnection,
  handler: T,
  options: { checkSignalingState?: boolean } = {}
): T {
  const { checkSignalingState = false } = options;

  return ((...args: Parameters<T>) => {
    const isClosed = checkSignalingState
      ? pc.signalingState === 'closed'
      : pc.connectionState === 'closed';

    if (isClosed) return;
    handler(...args);
  }) as T;
}

/**
 * Type-safe wrapper for onconnectionstatechange handler.
 */
export function guardedConnectionStateHandler(
  pc: RTCPeerConnection,
  handler: () => void
): () => void {
  return createGuardedHandler(pc, handler);
}

/**
 * Type-safe wrapper for onicegatheringstatechange handler.
 */
export function guardedIceGatheringHandler(
  pc: RTCPeerConnection,
  handler: () => void
): () => void {
  return createGuardedHandler(pc, handler);
}

/**
 * Type-safe wrapper for onsignalingstatechange handler.
 */
export function guardedSignalingStateHandler(
  pc: RTCPeerConnection,
  handler: () => void
): () => void {
  return createGuardedHandler(pc, handler, { checkSignalingState: true });
}

/**
 * Type-safe wrapper for onicecandidate handler.
 */
export function guardedIceCandidateHandler(
  pc: RTCPeerConnection,
  handler: (event: RTCPeerConnectionIceEvent) => void
): (event: RTCPeerConnectionIceEvent) => void {
  return (event: RTCPeerConnectionIceEvent) => {
    if (pc.connectionState === 'closed') return;
    handler(event);
  };
}

/**
 * Type-safe wrapper for ontrack handler.
 */
export function guardedTrackHandler(
  pc: RTCPeerConnection,
  handler: (event: RTCTrackEvent) => void
): (event: RTCTrackEvent) => void {
  return (event: RTCTrackEvent) => {
    if (pc.connectionState === 'closed') return;
    handler(event);
  };
}

/**
 * Type-safe wrapper for ondatachannel handler.
 */
export function guardedDataChannelHandler(
  pc: RTCPeerConnection,
  handler: (event: RTCDataChannelEvent) => void
): (event: RTCDataChannelEvent) => void {
  return (event: RTCDataChannelEvent) => {
    if (pc.connectionState === 'closed') return;
    handler(event);
  };
}

/**
 * Type-safe wrapper for onnegotiationneeded handler.
 */
export function guardedNegotiationHandler(
  pc: RTCPeerConnection,
  handler: () => void
): () => void {
  return createGuardedHandler(pc, handler, { checkSignalingState: true });
}

/**
 * Callbacks for setting up RTCPeerConnection event handlers.
 */
export interface PeerConnectionHandlerCallbacks {
  onConnectionStateChange?: (state: RTCPeerConnectionState) => void;
  onIceGatheringStateChange?: (state: RTCIceGatheringState) => void;
  onSignalingStateChange?: (state: RTCSignalingState) => void;
  onIceCandidate?: (candidate: RTCIceCandidate | null) => void;
  onTrack?: (event: RTCTrackEvent) => void;
  onDataChannel?: (event: RTCDataChannelEvent) => void;
  onNegotiationNeeded?: () => void;
  onIceConnectionStateChange?: (state: RTCIceConnectionState) => void;
}

/**
 * Sets up all event handlers on a RTCPeerConnection with guards.
 * Each handler is wrapped to prevent execution after connection is closed.
 */
export function setupPeerConnectionHandlers(
  pc: RTCPeerConnection,
  callbacks: PeerConnectionHandlerCallbacks
): void {
  const {
    onConnectionStateChange,
    onIceGatheringStateChange,
    onSignalingStateChange,
    onIceCandidate,
    onTrack,
    onDataChannel,
    onNegotiationNeeded,
    onIceConnectionStateChange,
  } = callbacks;

  if (onConnectionStateChange) {
    pc.onconnectionstatechange = guardedConnectionStateHandler(pc, () => {
      onConnectionStateChange(pc.connectionState);
    });
  }

  if (onIceGatheringStateChange) {
    pc.onicegatheringstatechange = guardedIceGatheringHandler(pc, () => {
      onIceGatheringStateChange(pc.iceGatheringState);
    });
  }

  if (onSignalingStateChange) {
    pc.onsignalingstatechange = guardedSignalingStateHandler(pc, () => {
      onSignalingStateChange(pc.signalingState);
    });
  }

  if (onIceCandidate) {
    pc.onicecandidate = guardedIceCandidateHandler(pc, (event) => {
      onIceCandidate(event.candidate);
    });
  }

  if (onTrack) {
    pc.ontrack = guardedTrackHandler(pc, onTrack);
  }

  if (onDataChannel) {
    pc.ondatachannel = guardedDataChannelHandler(pc, onDataChannel);
  }

  if (onNegotiationNeeded) {
    pc.onnegotiationneeded = guardedNegotiationHandler(pc, onNegotiationNeeded);
  }

  if (onIceConnectionStateChange) {
    pc.oniceconnectionstatechange = guardedConnectionStateHandler(pc, () => {
      onIceConnectionStateChange(pc.iceConnectionState);
    });
  }
}
