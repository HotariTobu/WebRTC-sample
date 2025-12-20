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
