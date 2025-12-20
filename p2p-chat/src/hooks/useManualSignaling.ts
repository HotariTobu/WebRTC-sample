import { useCallback, useState } from 'react';
import {
  addTracksWithDeduplication,
  waitForIceGathering,
  loggers,
  parseSDPJson,
  parseCandidateJson,
} from '@/utils';
import {
  type Result,
  type WebRTCError,
  success,
  failure,
  createWebRTCError,
} from '@/types/result';

const log = loggers.manualSignaling;

interface UseManualSignalingOptions {
  /** Get current peer connection */
  getPc: () => RTCPeerConnection | null;
  /** Create new peer connection */
  createConnection: () => RTCPeerConnection;
  /** Create data channel on peer connection */
  createDataChannel: (pc: RTCPeerConnection) => void;
  /** Start media and get stream */
  startMedia: () => Promise<Result<MediaStream, WebRTCError>>;
  /** Pending ICE candidates ref for processing after remote description */
  pendingCandidatesRef: React.MutableRefObject<RTCIceCandidateInit[]>;
  /** Called when remote description is set */
  onRemoteDescriptionSet?: () => void;
}

interface UseManualSignalingReturn {
  /** Current local SDP JSON string */
  localSDP: string;
  /** Collected ICE candidates */
  iceCandidates: RTCIceCandidateInit[];
  /** Whether ICE gathering is in progress */
  isGathering: boolean;
  /** Generate offer and return SDP JSON */
  generateOffer: () => Promise<Result<string, WebRTCError>>;
  /** Generate answer and return SDP JSON */
  generateAnswer: () => Promise<Result<string, WebRTCError>>;
  /** Apply remote SDP from JSON string */
  applyRemoteSDP: (sdpJson: string) => Promise<Result<void, WebRTCError>>;
  /** Add remote ICE candidate from JSON string */
  addRemoteCandidate: (candidateJson: string) => Promise<Result<void, WebRTCError>>;
  /** Collect ICE candidate for manual exchange */
  collectIceCandidate: (candidate: RTCIceCandidate) => void;
  /** Clear all state */
  clearState: () => void;
}

/**
 * Unified hook for manual SDP exchange signaling mode.
 * Handles offer/answer generation, remote SDP application, and ICE candidate management.
 */
export function useManualSignaling({
  getPc,
  createConnection,
  createDataChannel,
  startMedia,
  pendingCandidatesRef,
  onRemoteDescriptionSet,
}: UseManualSignalingOptions): UseManualSignalingReturn {
  const [localSDP, setLocalSDP] = useState('');
  const [iceCandidates, setIceCandidates] = useState<RTCIceCandidateInit[]>([]);
  const [isGathering, setIsGathering] = useState(false);

  // Ensure peer connection exists, create if needed
  const ensurePeerConnection = useCallback(
    (createDataChannelOnNew: boolean): RTCPeerConnection => {
      let pc = getPc();
      if (!pc || pc.signalingState === 'closed') {
        pc = createConnection();
        if (createDataChannelOnNew) {
          createDataChannel(pc);
        }
      }
      return pc;
    },
    [getPc, createConnection, createDataChannel]
  );

  // Start media and add tracks to peer connection
  const prepareMediaTracks = useCallback(
    async (pc: RTCPeerConnection): Promise<void> => {
      const mediaResult = await startMedia();
      if (mediaResult.success) {
        addTracksWithDeduplication(pc, mediaResult.data);
      }
    },
    [startMedia]
  );

  // Generate an offer and return it as JSON string
  const generateOffer = useCallback(async (): Promise<Result<string, WebRTCError>> => {
    try {
      setIsGathering(true);
      setIceCandidates([]);

      const pc = ensurePeerConnection(true);
      await prepareMediaTracks(pc);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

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
  }, [ensurePeerConnection, prepareMediaTracks]);

  // Generate an answer and return it as JSON string
  const generateAnswer = useCallback(async (): Promise<Result<string, WebRTCError>> => {
    try {
      setIsGathering(true);
      setIceCandidates([]);

      const pc = ensurePeerConnection(false);
      await prepareMediaTracks(pc);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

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
  }, [ensurePeerConnection, prepareMediaTracks]);

  // Apply remote SDP from JSON string
  const applyRemoteSDP = useCallback(
    async (sdpJson: string): Promise<Result<void, WebRTCError>> => {
      const parseResult = parseSDPJson(sdpJson);
      if (!parseResult.success) {
        log.error('Failed to parse remote SDP', parseResult.error.message);
        return failure(parseResult.error);
      }

      try {
        const pc = ensurePeerConnection(false);
        await pc.setRemoteDescription(parseResult.data);

        // Apply pending ICE candidates
        for (const candidate of pendingCandidatesRef.current) {
          await pc.addIceCandidate(candidate);
        }
        pendingCandidatesRef.current = [];

        onRemoteDescriptionSet?.();
        return success(undefined);
      } catch (err) {
        log.error('Failed to apply remote SDP', err);
        return failure(createWebRTCError('SDP_PARSE_ERROR', 'Failed to apply remote SDP', err));
      }
    },
    [ensurePeerConnection, pendingCandidatesRef, onRemoteDescriptionSet]
  );

  // Add a remote ICE candidate from JSON string
  const addRemoteCandidate = useCallback(
    async (candidateJson: string): Promise<Result<void, WebRTCError>> => {
      const pc = getPc();
      if (!pc) {
        return failure(createWebRTCError('PEER_CONNECTION_FAILED', 'No peer connection available'));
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
        return failure(
          createWebRTCError('SIGNALING_MESSAGE_PARSE_ERROR', 'Failed to add remote candidate', err)
        );
      }
    },
    [getPc]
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
