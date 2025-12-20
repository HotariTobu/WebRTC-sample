import { useCallback, useState } from 'react';

interface UseManualSignalingOptions {
  pc: RTCPeerConnection | null;
  onRemoteDescriptionSet?: () => void;
}

interface UseManualSignalingReturn {
  localSDP: string;
  iceCandidates: RTCIceCandidateInit[];
  isGathering: boolean;
  generateOffer: () => Promise<string | null>;
  generateAnswer: () => Promise<string | null>;
  applyRemoteSDP: (sdp: string) => Promise<boolean>;
  addRemoteCandidate: (candidateJson: string) => Promise<boolean>;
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
  const generateOffer = useCallback(async (): Promise<string | null> => {
    if (!pc) return null;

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

      return sdpJson;
    } catch (err) {
      console.error('Failed to generate offer:', err);
      setIsGathering(false);
      return null;
    }
  }, [pc]);

  // Generate an answer and return it as JSON string
  const generateAnswer = useCallback(async (): Promise<string | null> => {
    if (!pc) return null;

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

      return sdpJson;
    } catch (err) {
      console.error('Failed to generate answer:', err);
      setIsGathering(false);
      return null;
    }
  }, [pc]);

  // Apply remote SDP from JSON string
  const applyRemoteSDP = useCallback(
    async (sdpJson: string): Promise<boolean> => {
      if (!pc) return false;

      try {
        const sdp = JSON.parse(sdpJson) as RTCSessionDescriptionInit;
        await pc.setRemoteDescription(sdp);
        onRemoteDescriptionSet?.();
        return true;
      } catch (err) {
        console.error('Failed to apply remote SDP:', err);
        return false;
      }
    },
    [pc, onRemoteDescriptionSet]
  );

  // Add a remote ICE candidate from JSON string
  const addRemoteCandidate = useCallback(
    async (candidateJson: string): Promise<boolean> => {
      if (!pc) return false;

      try {
        const candidate = JSON.parse(candidateJson) as RTCIceCandidateInit;
        await pc.addIceCandidate(candidate);
        return true;
      } catch (err) {
        console.error('Failed to add remote candidate:', err);
        return false;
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

// Helper function to wait for ICE gathering to complete
function waitForIceGathering(pc: RTCPeerConnection, timeout = 5000): Promise<void> {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') {
      resolve();
      return;
    }

    const timeoutId = setTimeout(() => {
      pc.removeEventListener('icegatheringstatechange', checkState);
      resolve();
    }, timeout);

    const checkState = () => {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(timeoutId);
        pc.removeEventListener('icegatheringstatechange', checkState);
        resolve();
      }
    };

    pc.addEventListener('icegatheringstatechange', checkState);
  });
}
