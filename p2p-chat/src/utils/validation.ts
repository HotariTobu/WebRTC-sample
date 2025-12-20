import {
  SignalingMessageSchema,
  RTCSessionDescriptionInitSchema,
  RTCIceCandidateInitSchema,
} from '@/types/signaling.schema';
import type { SignalingMessage } from '@/types/signaling';
import type { Result, WebRTCError } from '@/types/result';
import { success, failure, createWebRTCError } from '@/types/result';

/**
 * Parse and validate a signaling message from JSON string.
 */
export function parseSignalingMessage(
  data: string
): Result<SignalingMessage, WebRTCError> {
  try {
    const parsed = JSON.parse(data);
    const result = SignalingMessageSchema.safeParse(parsed);

    if (!result.success) {
      return failure(
        createWebRTCError(
          'SIGNALING_MESSAGE_PARSE_ERROR',
          `Invalid signaling message: ${result.error.message}`
        )
      );
    }

    return success(result.data as SignalingMessage);
  } catch (err) {
    return failure(
      createWebRTCError(
        'SIGNALING_MESSAGE_PARSE_ERROR',
        'Failed to parse signaling message JSON',
        err
      )
    );
  }
}

/**
 * Parse and validate an SDP from JSON string.
 */
export function parseSDPJson(
  json: string
): Result<RTCSessionDescriptionInit, WebRTCError> {
  try {
    const parsed = JSON.parse(json);
    const result = RTCSessionDescriptionInitSchema.safeParse(parsed);

    if (!result.success) {
      return failure(
        createWebRTCError(
          'SDP_PARSE_ERROR',
          `Invalid SDP: ${result.error.message}`
        )
      );
    }

    return success(result.data as RTCSessionDescriptionInit);
  } catch (err) {
    return failure(
      createWebRTCError('SDP_PARSE_ERROR', 'Failed to parse SDP JSON', err)
    );
  }
}

/**
 * Parse and validate an ICE candidate from JSON string.
 */
export function parseCandidateJson(
  json: string
): Result<RTCIceCandidateInit, WebRTCError> {
  try {
    const parsed = JSON.parse(json);
    const result = RTCIceCandidateInitSchema.safeParse(parsed);

    if (!result.success) {
      return failure(
        createWebRTCError(
          'SIGNALING_MESSAGE_PARSE_ERROR',
          `Invalid ICE candidate: ${result.error.message}`
        )
      );
    }

    return success(result.data as RTCIceCandidateInit);
  } catch (err) {
    return failure(
      createWebRTCError(
        'SIGNALING_MESSAGE_PARSE_ERROR',
        'Failed to parse ICE candidate JSON',
        err
      )
    );
  }
}
