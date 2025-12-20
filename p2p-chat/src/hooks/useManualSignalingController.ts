import { useCallback, useState } from 'react';
import { addTracksWithDeduplication, waitForIceGathering, loggers, parseSDPJson } from '@/utils';
import type { Result, WebRTCError } from '@/types/result';

const log = loggers.manualSignaling;

interface UseManualSignalingControllerOptions {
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
}

interface UseManualSignalingControllerReturn {
  /** Current local SDP JSON string */
  localSDP: string;
  /** Whether ICE gathering is in progress */
  isGathering: boolean;
  /** Generate offer and return SDP JSON */
  generateOffer: () => Promise<string | null>;
  /** Generate answer and return SDP JSON */
  generateAnswer: () => Promise<string | null>;
  /** Apply remote SDP from JSON string */
  applyRemoteSDP: (sdpJson: string) => Promise<boolean>;
  /** Clear local state */
  clearState: () => void;
}

/**
 * Controller hook for manual SDP exchange signaling mode.
 * Handles offer/answer generation and remote SDP application.
 */
export function useManualSignalingController({
  getPc,
  createConnection,
  createDataChannel,
  startMedia,
  pendingCandidatesRef,
}: UseManualSignalingControllerOptions): UseManualSignalingControllerReturn {
  const [localSDP, setLocalSDP] = useState('');
  const [isGathering, setIsGathering] = useState(false);

  // Generate offer
  const generateOffer = useCallback(async (): Promise<string | null> => {
    try {
      setIsGathering(true);

      let pc = getPc();
      if (!pc || pc.signalingState === 'closed') {
        pc = createConnection();
        createDataChannel(pc);
      }

      const mediaResult = await startMedia();
      if (mediaResult.success) {
        addTracksWithDeduplication(pc, mediaResult.data);
      }

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      await waitForIceGathering(pc);

      const sdpJson = JSON.stringify(pc.localDescription);
      setLocalSDP(sdpJson);
      setIsGathering(false);
      return sdpJson;
    } catch (err) {
      log.error('generateOffer failed', err);
      setIsGathering(false);
      return null;
    }
  }, [getPc, createConnection, createDataChannel, startMedia]);

  // Generate answer
  const generateAnswer = useCallback(async (): Promise<string | null> => {
    try {
      setIsGathering(true);

      let pc = getPc();
      if (!pc || pc.signalingState === 'closed') {
        pc = createConnection();
      }

      const mediaResult = await startMedia();
      if (mediaResult.success) {
        addTracksWithDeduplication(pc, mediaResult.data);
      }

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      await waitForIceGathering(pc);

      const sdpJson = JSON.stringify(pc.localDescription);
      setLocalSDP(sdpJson);
      setIsGathering(false);
      return sdpJson;
    } catch (err) {
      log.error('generateAnswer failed', err);
      setIsGathering(false);
      return null;
    }
  }, [getPc, createConnection, startMedia]);

  // Apply remote SDP
  const applyRemoteSDP = useCallback(
    async (sdpJson: string): Promise<boolean> => {
      const parseResult = parseSDPJson(sdpJson);
      if (!parseResult.success) {
        log.error('Failed to parse remote SDP', parseResult.error.message);
        return false;
      }

      try {
        let pc = getPc();
        if (!pc || pc.signalingState === 'closed') {
          pc = createConnection();
        }

        await pc.setRemoteDescription(parseResult.data);

        // Apply pending ICE candidates
        pendingCandidatesRef.current.forEach((candidate) => {
          pc!.addIceCandidate(candidate);
        });
        pendingCandidatesRef.current = [];

        return true;
      } catch (err) {
        log.error('applyRemoteSDP failed', err);
        return false;
      }
    },
    [getPc, createConnection, pendingCandidatesRef]
  );

  // Clear state
  const clearState = useCallback(() => {
    setLocalSDP('');
    setIsGathering(false);
  }, []);

  return {
    localSDP,
    isGathering,
    generateOffer,
    generateAnswer,
    applyRemoteSDP,
    clearState,
  };
}
