import { z } from 'zod';

// RTCSessionDescriptionInit schema
const RTCSessionDescriptionInitSchema = z.object({
  type: z.enum(['offer', 'answer', 'pranswer', 'rollback']),
  sdp: z.string().optional(),
});

// RTCIceCandidateInit schema
const RTCIceCandidateInitSchema = z.object({
  candidate: z.string().optional(),
  sdpMid: z.string().nullable().optional(),
  sdpMLineIndex: z.number().nullable().optional(),
  usernameFragment: z.string().nullable().optional(),
});

// Individual message schemas
const RegisterMessageSchema = z.object({
  type: z.literal('register'),
  peerId: z.string(),
});

const RegisteredMessageSchema = z.object({
  type: z.literal('registered'),
  peerId: z.string(),
  peers: z.array(z.string()),
});

const UserJoinedMessageSchema = z.object({
  type: z.literal('user-joined'),
  peerId: z.string(),
});

const UserLeftMessageSchema = z.object({
  type: z.literal('user-left'),
  peerId: z.string(),
});

const VideoOfferMessageSchema = z.object({
  type: z.literal('video-offer'),
  from: z.string(),
  target: z.string(),
  sdp: RTCSessionDescriptionInitSchema,
});

const VideoAnswerMessageSchema = z.object({
  type: z.literal('video-answer'),
  from: z.string(),
  target: z.string(),
  sdp: RTCSessionDescriptionInitSchema,
});

const NewIceCandidateMessageSchema = z.object({
  type: z.literal('new-ice-candidate'),
  from: z.string(),
  target: z.string(),
  candidate: RTCIceCandidateInitSchema,
});

const HangUpMessageSchema = z.object({
  type: z.literal('hang-up'),
  from: z.string(),
  target: z.string(),
});

const ErrorMessageSchema = z.object({
  type: z.literal('error'),
  message: z.string(),
});

// Union of all signaling message types
export const SignalingMessageSchema = z.discriminatedUnion('type', [
  RegisterMessageSchema,
  RegisteredMessageSchema,
  UserJoinedMessageSchema,
  UserLeftMessageSchema,
  VideoOfferMessageSchema,
  VideoAnswerMessageSchema,
  NewIceCandidateMessageSchema,
  HangUpMessageSchema,
  ErrorMessageSchema,
]);

// Export individual schemas for specific use cases
export {
  RTCSessionDescriptionInitSchema,
  RTCIceCandidateInitSchema,
};

// Inferred types from schemas (useful for type checking)
export type ValidatedSignalingMessage = z.infer<typeof SignalingMessageSchema>;
