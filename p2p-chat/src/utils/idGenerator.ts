// ID generation utilities

/**
 * Generate a random peer ID.
 */
export function generatePeerId(): string {
  return `peer-${Math.random().toString(36).substring(2, 8)}`;
}

/**
 * Generate a random message ID.
 */
export function generateMessageId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
}
