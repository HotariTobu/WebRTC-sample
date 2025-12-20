import { useCallback, useState } from 'react';
import { waitForIceGathering, loggers, parseSDPJson, parseCandidateJson } from '@/utils';
import {
  type Result,
  type WebRTCError,
  success,
  failure,
  createWebRTCError,
} from '@/types/result';

const log = loggers.manualSignaling;

interface UseManualSignalingOptions {
  pc: RTCPeerConnection | null;
  onRemoteDescriptionSet?: () => void;
}

interface UseManualSignalingReturn {
  localSDP: string;
  iceCandidates: RTCIceCandidateInit[];
  isGathering: boolean;
  generateOffer: () => Promise<Result<string, WebRTCError>>;
  generateAnswer: () => Promise<Result<string, WebRTCError>>;
  applyRemoteSDP: (sdp: string) => Promise<Result<void, WebRTCError>>;
  addRemoteCandidate: (candidateJson: string) => Promise<Result<void, WebRTCError>>;
  collectIceCandidate: (candidate: RTCIceCandidate) => void;
  clearState: () => void;
}

export function useManualSignaling({
  pc,
  onRemoteDescriptionSet,
}: UseManualSignalingOptions): UseManualSignalingReturn {
  const [localSDP, setLocalSDP] = useState('');
  const [iceCandidates, setIceCandidates] = useState<RTCIceCandidateInit[]>([]);
  const [isGathering, setIsGathering] = useState(false);

  // Generate an offer and return it as JSON string
  const generateOffer = useCallback(async (): Promise<Result<string, WebRTCError>> => {
    if (!pc) {
      return failure(createWebRTCError('PEER_CONNECTION_FAILED', 'No peer connection available'));
    }

    try {
      setIsGathering(true);
      setIceCandidates([]);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // Wait for ICE gathering to complete or timeout
      await waitForIceGathering(pc);

      const sdpJson = JSON.stringify(pc.localDescription);
      setLocalSDP(sdpJson);
      setIsGathering(false);

      return success(sdpJson);
    } catch (err) {
      log.error('Failed to generate offer', err);
      setIsGathering(false);
      return failure(createWebRTCError('SDP_GENERATION_ERROR', 'Failed to generate offer', err));
    }
  }, [pc]);

  // Generate an answer and return it as JSON string
  const generateAnswer = useCallback(async (): Promise<Result<string, WebRTCError>> => {
    if (!pc) {
      return failure(createWebRTCError('PEER_CONNECTION_FAILED', 'No peer connection available'));
    }

    try {
      setIsGathering(true);
      setIceCandidates([]);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      // Wait for ICE gathering to complete or timeout
      await waitForIceGathering(pc);

      const sdpJson = JSON.stringify(pc.localDescription);
      setLocalSDP(sdpJson);
      setIsGathering(false);

      return success(sdpJson);
    } catch (err) {
      log.error('Failed to generate answer', err);
      setIsGathering(false);
      return failure(createWebRTCError('SDP_GENERATION_ERROR', 'Failed to generate answer', err));
    }
  }, [pc]);

  // Apply remote SDP from JSON string
  const applyRemoteSDP = useCallback(
    async (sdpJson: string): Promise<Result<void, WebRTCError>> => {
      if (!pc) {
        return failure({ code: 'PEER_CONNECTION_FAILED', message: 'No peer connection available' });
      }

      const parseResult = parseSDPJson(sdpJson);
      if (!parseResult.success) {
        log.error('Failed to parse remote SDP', parseResult.error.message);
        return failure(parseResult.error);
      }

      try {
        await pc.setRemoteDescription(parseResult.data);
        onRemoteDescriptionSet?.();
        return success(undefined);
      } catch (err) {
        log.error('Failed to apply remote SDP', err);
        return failure({ code: 'SDP_PARSE_ERROR', message: 'Failed to apply remote SDP' });
      }
    },
    [pc, onRemoteDescriptionSet]
  );

  // Add a remote ICE candidate from JSON string
  const addRemoteCandidate = useCallback(
    async (candidateJson: string): Promise<Result<void, WebRTCError>> => {
      if (!pc) {
        return failure({ code: 'PEER_CONNECTION_FAILED', message: 'No peer connection available' });
      }

      const parseResult = parseCandidateJson(candidateJson);
      if (!parseResult.success) {
        log.error('Failed to parse remote candidate', parseResult.error.message);
        return failure(parseResult.error);
      }

      try {
        await pc.addIceCandidate(parseResult.data);
        return success(undefined);
      } catch (err) {
        log.error('Failed to add remote candidate', err);
        return failure({ code: 'SIGNALING_MESSAGE_PARSE_ERROR', message: 'Failed to add remote candidate' });
      }
    },
    [pc]
  );

  // Collect ICE candidate for manual exchange
  const collectIceCandidate = useCallback((candidate: RTCIceCandidate) => {
    setIceCandidates((prev) => [...prev, candidate.toJSON()]);
  }, []);

  // Clear all state
  const clearState = useCallback(() => {
    setLocalSDP('');
    setIceCandidates([]);
    setIsGathering(false);
  }, []);

  return {
    localSDP,
    iceCandidates,
    isGathering,
    generateOffer,
    generateAnswer,
    applyRemoteSDP,
    addRemoteCandidate,
    collectIceCandidate,
    clearState,
  };
}
