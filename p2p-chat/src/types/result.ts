// Result type for consistent error handling

/**
 * Result type representing either success or failure.
 * Use this for operations that can fail, instead of throwing exceptions.
 */
export type Result<T, E = Error> =
  | { success: true; data: T }
  | { success: false; error: E };

/**
 * WebRTC-specific error type with structured error codes.
 */
export interface WebRTCError {
  code: WebRTCErrorCode;
  message: string;
  originalError?: Error;
}

/**
 * Error codes for WebRTC operations.
 */
export type WebRTCErrorCode =
  | 'MEDIA_ACCESS_DENIED'
  | 'MEDIA_NOT_FOUND'
  | 'MEDIA_IN_USE'
  | 'MEDIA_CONSTRAINTS_ERROR'
  | 'SIGNALING_CONNECTION_FAILED'
  | 'SIGNALING_MESSAGE_PARSE_ERROR'
  | 'ICE_GATHERING_TIMEOUT'
  | 'PEER_CONNECTION_FAILED'
  | 'DATA_CHANNEL_ERROR'
  | 'SDP_PARSE_ERROR'
  | 'SDP_GENERATION_ERROR'
  | 'UNKNOWN_ERROR';

/**
 * Create a success result.
 */
export function success<T>(data: T): Result<T, never> {
  return { success: true, data };
}

/**
 * Create a failure result.
 */
export function failure<E>(error: E): Result<never, E> {
  return { success: false, error };
}

/**
 * Create a WebRTCError from a caught error.
 */
export function createWebRTCError(
  code: WebRTCErrorCode,
  message: string,
  originalError?: unknown
): WebRTCError {
  return {
    code,
    message,
    originalError: originalError instanceof Error ? originalError : undefined,
  };
}

/**
 * Type guard to check if a result is successful.
 */
export function isSuccess<T, E>(result: Result<T, E>): result is { success: true; data: T } {
  return result.success;
}

/**
 * Type guard to check if a result is a failure.
 */
export function isFailure<T, E>(result: Result<T, E>): result is { success: false; error: E } {
  return !result.success;
}
