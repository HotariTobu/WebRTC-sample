import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useSignaling } from '@/hooks/useSignaling';
import { useManualSignaling } from '@/hooks/useManualSignaling';
import type { SignalingMessage, SignalingMode } from '@/types/signaling';

interface SignalingContextValue {
  // Mode
  signalingMode: SignalingMode;
  setSignalingMode: (mode: SignalingMode) => void;

  // WebSocket signaling
  isSignalingConnected: boolean;
  remotePeers: string[];
  connectToSignalingServer: (peerId: string) => void;
  disconnectFromSignalingServer: () => void;
  sendOffer: (target: string, sdp: RTCSessionDescriptionInit) => void;
  sendAnswer: (target: string, sdp: RTCSessionDescriptionInit) => void;
  sendIceCandidate: (target: string, candidate: RTCIceCandidateInit) => void;
  sendHangUp: (target: string) => void;

  // Manual signaling
  localSDP: string;
  iceCandidates: RTCIceCandidateInit[];
  isGathering: boolean;
  setLocalSDP: (sdp: string) => void;
  setIsGathering: (gathering: boolean) => void;
  collectIceCandidate: (candidate: RTCIceCandidate) => void;
  clearManualState: () => void;

  // Manual signaling operations (requires PC)
  manualGenerateOffer: (pc: RTCPeerConnection) => Promise<string | null>;
  manualGenerateAnswer: (pc: RTCPeerConnection) => Promise<string | null>;
  manualApplyRemoteSDP: (pc: RTCPeerConnection, sdpJson: string) => Promise<boolean>;
  manualAddRemoteCandidate: (pc: RTCPeerConnection, candidateJson: string) => Promise<boolean>;
}

const SignalingContext = createContext<SignalingContextValue | null>(null);

interface SignalingProviderProps {
  children: ReactNode;
  pc: RTCPeerConnection | null;
  onSignalingMessage?: (message: SignalingMessage) => void;
  onPeerJoined?: (peerId: string) => void;
  onPeerLeft?: (peerId: string) => void;
}

export function SignalingProvider({
  children,
  pc,
  onSignalingMessage,
  onPeerJoined,
  onPeerLeft,
}: SignalingProviderProps) {
  const [signalingMode, setSignalingMode] = useState<SignalingMode>('websocket');
  const [manualLocalSDP, setManualLocalSDP] = useState('');
  const [manualIsGathering, setManualIsGathering] = useState(false);

  // Refs for callbacks
  const onSignalingMessageRef = useRef(onSignalingMessage);
  onSignalingMessageRef.current = onSignalingMessage;

  // WebSocket signaling
  const signaling = useSignaling({
    onMessage: (message) => onSignalingMessageRef.current?.(message),
    onPeerJoined,
    onPeerLeft,
    onError: (error) => console.error('Signaling error:', error),
  });

  // Manual signaling
  const manualSignaling = useManualSignaling({
    pc,
    onRemoteDescriptionSet: () => {
      console.log('[SignalingContext] Remote description set');
    },
  });

  const connectToSignalingServer = useCallback(
    (peerId: string) => {
      signaling.connect(peerId);
    },
    [signaling]
  );

  const disconnectFromSignalingServer = useCallback(() => {
    signaling.disconnect();
  }, [signaling]);

  // Wrapper for manual generateOffer
  const manualGenerateOffer = useCallback(
    async (peerConnection: RTCPeerConnection): Promise<string | null> => {
      try {
        setManualIsGathering(true);

        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);

        // Wait for ICE gathering
        await waitForIceGathering(peerConnection);

        const sdpJson = JSON.stringify(peerConnection.localDescription);
        setManualLocalSDP(sdpJson);
        setManualIsGathering(false);
        return sdpJson;
      } catch (err) {
        console.error('Failed to generate offer:', err);
        setManualIsGathering(false);
        return null;
      }
    },
    []
  );

  // Wrapper for manual generateAnswer
  const manualGenerateAnswer = useCallback(
    async (peerConnection: RTCPeerConnection): Promise<string | null> => {
      try {
        setManualIsGathering(true);

        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);

        // Wait for ICE gathering
        await waitForIceGathering(peerConnection);

        const sdpJson = JSON.stringify(peerConnection.localDescription);
        setManualLocalSDP(sdpJson);
        setManualIsGathering(false);
        return sdpJson;
      } catch (err) {
        console.error('Failed to generate answer:', err);
        setManualIsGathering(false);
        return null;
      }
    },
    []
  );

  // Wrapper for applyRemoteSDP
  const manualApplyRemoteSDP = useCallback(
    async (peerConnection: RTCPeerConnection, sdpJson: string): Promise<boolean> => {
      try {
        const sdp = JSON.parse(sdpJson) as RTCSessionDescriptionInit;
        await peerConnection.setRemoteDescription(sdp);
        return true;
      } catch (err) {
        console.error('Failed to apply remote SDP:', err);
        return false;
      }
    },
    []
  );

  // Wrapper for addRemoteCandidate
  const manualAddRemoteCandidate = useCallback(
    async (peerConnection: RTCPeerConnection, candidateJson: string): Promise<boolean> => {
      try {
        const candidate = JSON.parse(candidateJson) as RTCIceCandidateInit;
        await peerConnection.addIceCandidate(candidate);
        return true;
      } catch (err) {
        console.error('Failed to add remote candidate:', err);
        return false;
      }
    },
    []
  );

  const clearManualState = useCallback(() => {
    setManualLocalSDP('');
    setManualIsGathering(false);
    manualSignaling.clearState();
  }, [manualSignaling]);

  const value: SignalingContextValue = {
    signalingMode,
    setSignalingMode,
    isSignalingConnected: signaling.isConnected,
    remotePeers: signaling.remotePeers,
    connectToSignalingServer,
    disconnectFromSignalingServer,
    sendOffer: signaling.sendOffer,
    sendAnswer: signaling.sendAnswer,
    sendIceCandidate: signaling.sendIceCandidate,
    sendHangUp: signaling.sendHangUp,
    localSDP: manualLocalSDP,
    iceCandidates: manualSignaling.iceCandidates,
    isGathering: manualIsGathering,
    setLocalSDP: setManualLocalSDP,
    setIsGathering: setManualIsGathering,
    collectIceCandidate: manualSignaling.collectIceCandidate,
    clearManualState,
    manualGenerateOffer,
    manualGenerateAnswer,
    manualApplyRemoteSDP,
    manualAddRemoteCandidate,
  };

  return (
    <SignalingContext.Provider value={value}>
      {children}
    </SignalingContext.Provider>
  );
}

export function useSignalingContext() {
  const context = useContext(SignalingContext);
  if (!context) {
    throw new Error('useSignalingContext must be used within a SignalingProvider');
  }
  return context;
}

// Helper function to wait for ICE gathering
function waitForIceGathering(
  pc: RTCPeerConnection,
  timeout = 5000
): Promise<void> {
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
