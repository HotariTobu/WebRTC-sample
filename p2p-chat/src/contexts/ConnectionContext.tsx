import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePeerConnection } from '@/hooks/usePeerConnection';
import { useDataChannel } from '@/hooks/useDataChannel';
import { useMediaStream } from '@/hooks/useMediaStream';
import { useSignaling } from '@/hooks/useSignaling';
import { useManualSignaling } from '@/hooks/useManualSignaling';
import { usePerfectNegotiation } from '@/hooks/usePerfectNegotiation';
import { useCallController } from '@/hooks/useCallController';
import { generatePeerId, loggers } from '@/utils';
import type { ChatMessage, SignalingMessage, SignalingMode, ConnectionState } from '@/types/signaling';
import type { Result, WebRTCError } from '@/types/result';

const log = loggers.context;

// Sub-context value types for granular access
interface MediaContextValue {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;
  startMedia: () => Promise<Result<MediaStream, WebRTCError>>;
  stopMedia: () => void;
  toggleAudio: () => void;
  toggleVideo: () => void;
  mediaError: string | null;
}

interface SignalingContextValue {
  signalingMode: SignalingMode;
  setSignalingMode: (mode: SignalingMode) => void;
  isSignalingConnected: boolean;
  signalingError: string | null;
  remotePeers: string[];
  connectToSignalingServer: (peerId: string) => void;
  disconnectFromSignalingServer: () => void;
  localSDP: string;
  iceCandidates: RTCIceCandidateInit[];
  isGathering: boolean;
  generateOffer: () => Promise<string | null>;
  generateAnswer: () => Promise<string | null>;
  applyRemoteSDP: (sdp: string) => Promise<boolean>;
  addRemoteCandidate: (candidateJson: string) => Promise<Result<void, WebRTCError>>;
}

interface CallContextValue {
  connectionState: ConnectionState;
  isConnected: boolean;
  localPeerId: string;
  remotePeerId: string | null;
  callPeer: (remotePeerId: string) => Promise<void>;
  answerCall: () => Promise<void>;
  hangUp: () => void;
  incomingCall: { from: string; sdp: RTCSessionDescriptionInit } | null;
  acceptCall: () => Promise<void>;
  rejectCall: () => void;
}

interface ChatContextValue {
  messages: ChatMessage[];
  sendMessage: (content: string) => void;
  clearMessages: () => void;
}

// Combined context value (backwards compatible)
interface ConnectionContextValue extends
  MediaContextValue,
  Omit<SignalingContextValue, 'signalingError'>,
  CallContextValue,
  ChatContextValue {}

// Separate contexts for granular access
const MediaContext = createContext<MediaContextValue | null>(null);
const SignalingContextInternal = createContext<SignalingContextValue | null>(null);
const CallContextInternal = createContext<CallContextValue | null>(null);
const ChatContext = createContext<ChatContextValue | null>(null);
const ConnectionContext = createContext<ConnectionContextValue | null>(null);

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [signalingMode, setSignalingMode] = useState<SignalingMode>('websocket');
  const [localPeerId] = useState(generatePeerId);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  // Refs for callbacks (to avoid circular dependencies)
  const perfectNegotiationRef = useRef<ReturnType<typeof usePerfectNegotiation> | null>(null);
  const hangUpRef = useRef<() => void>(() => {});

  // Data channel (declared early for callController)
  const dataChannelRef = useRef<ReturnType<typeof useDataChannel> | null>(null);

  // Media stream (declared early for callController)
  const mediaRef = useRef<ReturnType<typeof useMediaStream> | null>(null);

  // Manual signaling (declared early for callController)
  const manualSignalingRef = useRef<ReturnType<typeof useManualSignaling> | null>(null);

  // WebRTC core
  const webrtc = usePeerConnection({
    onTrack: (event) => {
      if (event.streams[0]) {
        mediaRef.current?.setRemoteStream(event.streams[0]);
      }
    },
    onDataChannel: (event) => {
      dataChannelRef.current?.setChannel(event.channel);
    },
    onIceCandidate: (candidate) => {
      const currentRemotePeerId = callController.remotePeerIdRef.current;
      if (candidate && currentRemotePeerId) {
        if (signalingMode === 'websocket') {
          signaling.sendIceCandidate(currentRemotePeerId, candidate.toJSON());
        } else {
          manualSignalingRef.current?.collectIceCandidate(candidate);
        }
      }
    },
    onNegotiationNeeded: () => {
      log.debug('onNegotiationNeeded triggered');
      if (callController.isAnsweringRef.current || callController.isCallingRef.current) {
        log.debug('onNegotiationNeeded skipped - in call setup');
        return;
      }
      if (signalingMode === 'websocket' && callController.remotePeerIdRef.current) {
        perfectNegotiationRef.current?.handleNegotiationNeeded();
      }
    },
  });

  // Signaling (WebSocket mode)
  const signaling = useSignaling({
    onMessage: (message: SignalingMessage) => {
      log.debug('Signaling received message:', message.type);
      switch (message.type) {
        case 'video-offer': {
          const currentPc = webrtc.getPc();
          if (currentPc && currentPc.signalingState !== 'closed') {
            log.debug('Signaling handling via Perfect Negotiation');
            perfectNegotiationRef.current?.handleSignalingMessage({
              description: message.sdp,
            });
          } else {
            log.debug('Signaling setting incoming call from:', message.from);
            callController.setIncomingCall({ from: message.from, sdp: message.sdp });
            callController.setRemotePeerId(message.from);
          }
          break;
        }
        case 'video-answer':
          log.debug('Signaling handling video answer');
          perfectNegotiationRef.current?.handleSignalingMessage({
            description: message.sdp,
          });
          break;
        case 'new-ice-candidate': {
          const currentPc = webrtc.getPc();
          if (!currentPc || currentPc.signalingState === 'closed') {
            log.debug('Signaling queuing ICE candidate');
            pendingCandidatesRef.current.push(message.candidate);
          } else {
            log.debug('Signaling handling ICE candidate');
            perfectNegotiationRef.current?.handleSignalingMessage({
              candidate: message.candidate,
            });
          }
          break;
        }
        case 'hang-up':
          log.debug('Signaling handling hang-up');
          hangUpRef.current();
          break;
      }
    },
    onPeerJoined: (peerId) => {
      log.info('Peer joined:', peerId);
    },
    onPeerLeft: (peerId) => {
      log.info('Peer left:', peerId);
      if (peerId === callController.remotePeerId) {
        hangUpRef.current();
      }
    },
    onError: (error) => {
      log.error('Signaling error:', error);
    },
  });

  // Data channel
  const dataChannel = useDataChannel({ pc: webrtc.pc });
  useEffect(() => {
    dataChannelRef.current = dataChannel;
  }, [dataChannel]);

  // Media stream
  const media = useMediaStream({ pc: webrtc.pc });
  useEffect(() => {
    mediaRef.current = media;
  }, [media]);

  // Manual signaling (unified hook)
  const manualSignaling = useManualSignaling({
    getPc: webrtc.getPc,
    createConnection: webrtc.createConnection,
    createDataChannel: dataChannel.createChannel,
    startMedia: media.startMedia,
    pendingCandidatesRef,
  });
  useEffect(() => {
    manualSignalingRef.current = manualSignaling;
  }, [manualSignaling]);

  // Wrapper functions for backwards compatibility (Result -> simple types)
  const generateOfferWrapper = useCallback(async (): Promise<string | null> => {
    const result = await manualSignaling.generateOffer();
    return result.success ? result.data : null;
  }, [manualSignaling]);

  const generateAnswerWrapper = useCallback(async (): Promise<string | null> => {
    const result = await manualSignaling.generateAnswer();
    return result.success ? result.data : null;
  }, [manualSignaling]);

  const applyRemoteSDPWrapper = useCallback(async (sdp: string): Promise<boolean> => {
    const result = await manualSignaling.applyRemoteSDP(sdp);
    return result.success;
  }, [manualSignaling]);

  // Call controller
  const callController = useCallController({
    createConnection: webrtc.createConnection,
    closeConnection: webrtc.closeConnection,
    createDataChannel: dataChannel.createChannel,
    clearMessages: dataChannel.clearMessages,
    startMedia: media.startMedia,
    stopMedia: media.stopMedia,
    sendOffer: signaling.sendOffer,
    sendAnswer: signaling.sendAnswer,
    sendHangUp: signaling.sendHangUp,
    pendingCandidatesRef,
    signalingMode,
    clearManualState: () => {
      manualSignaling.clearState();
    },
  });

  // Determine polite role based on peer ID comparison
  const polite = useMemo(
    () => (callController.remotePeerId ? localPeerId < callController.remotePeerId : true),
    [localPeerId, callController.remotePeerId]
  );

  // Perfect negotiation
  const sendSignalingMessage = useCallback(
    (msg: { description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }) => {
      if (!callController.remotePeerId) return;

      if (msg.description) {
        if (msg.description.type === 'offer') {
          signaling.sendOffer(callController.remotePeerId, msg.description);
        } else if (msg.description.type === 'answer') {
          signaling.sendAnswer(callController.remotePeerId, msg.description);
        }
      } else if (msg.candidate) {
        signaling.sendIceCandidate(callController.remotePeerId, msg.candidate);
      }
    },
    [callController.remotePeerId, signaling]
  );

  const perfectNegotiation = usePerfectNegotiation({
    getPc: webrtc.getPc,
    polite,
    sendSignalingMessage,
  });

  // Keep refs updated
  useEffect(() => {
    perfectNegotiationRef.current = perfectNegotiation;
  }, [perfectNegotiation]);

  useEffect(() => {
    hangUpRef.current = callController.hangUp;
  }, [callController.hangUp]);

  // Signaling server methods
  const connectToSignalingServer = useCallback(
    (peerId: string) => signaling.connect(peerId),
    [signaling]
  );

  const disconnectFromSignalingServer = useCallback(
    () => signaling.disconnect(),
    [signaling]
  );

  // Sub-context values
  const mediaValue: MediaContextValue = {
    localStream: media.localStream,
    remoteStream: media.remoteStream,
    isAudioEnabled: media.isAudioEnabled,
    isVideoEnabled: media.isVideoEnabled,
    startMedia: media.startMedia,
    stopMedia: media.stopMedia,
    toggleAudio: media.toggleAudio,
    toggleVideo: media.toggleVideo,
    mediaError: media.mediaError,
  };

  const signalingValue: SignalingContextValue = {
    signalingMode,
    setSignalingMode,
    isSignalingConnected: signaling.isConnected,
    signalingError: signaling.error,
    remotePeers: signaling.remotePeers,
    connectToSignalingServer,
    disconnectFromSignalingServer,
    localSDP: manualSignaling.localSDP,
    iceCandidates: manualSignaling.iceCandidates,
    isGathering: manualSignaling.isGathering,
    generateOffer: generateOfferWrapper,
    generateAnswer: generateAnswerWrapper,
    applyRemoteSDP: applyRemoteSDPWrapper,
    addRemoteCandidate: manualSignaling.addRemoteCandidate,
  };

  const callValue: CallContextValue = {
    connectionState: webrtc.connectionState,
    isConnected: webrtc.isConnected,
    localPeerId,
    remotePeerId: callController.remotePeerId,
    callPeer: callController.callPeer,
    answerCall: callController.answerCall,
    hangUp: callController.hangUp,
    incomingCall: callController.incomingCall,
    acceptCall: callController.acceptCall,
    rejectCall: callController.rejectCall,
  };

  const chatValue: ChatContextValue = {
    messages: dataChannel.messages,
    sendMessage: dataChannel.sendMessage,
    clearMessages: dataChannel.clearMessages,
  };

  // Combined value for backwards compatibility
  const value: ConnectionContextValue = {
    ...mediaValue,
    ...signalingValue,
    ...callValue,
    ...chatValue,
  };

  return (
    <ConnectionContext.Provider value={value}>
      <MediaContext.Provider value={mediaValue}>
        <SignalingContextInternal.Provider value={signalingValue}>
          <CallContextInternal.Provider value={callValue}>
            <ChatContext.Provider value={chatValue}>
              {children}
            </ChatContext.Provider>
          </CallContextInternal.Provider>
        </SignalingContextInternal.Provider>
      </MediaContext.Provider>
    </ConnectionContext.Provider>
  );
}

// Main hook (backwards compatible)
// eslint-disable-next-line react-refresh/only-export-components
export function useConnectionContext() {
  const context = useContext(ConnectionContext);
  if (!context) {
    throw new Error('useConnectionContext must be used within a ConnectionProvider');
  }
  return context;
}

// Granular hooks for specific functionality
// eslint-disable-next-line react-refresh/only-export-components
export function useMediaContext() {
  const context = useContext(MediaContext);
  if (!context) {
    throw new Error('useMediaContext must be used within a ConnectionProvider');
  }
  return context;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSignalingContext() {
  const context = useContext(SignalingContextInternal);
  if (!context) {
    throw new Error('useSignalingContext must be used within a ConnectionProvider');
  }
  return context;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCallContext() {
  const context = useContext(CallContextInternal);
  if (!context) {
    throw new Error('useCallContext must be used within a ConnectionProvider');
  }
  return context;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useChatContext() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChatContext must be used within a ConnectionProvider');
  }
  return context;
}

// Type exports
export type {
  MediaContextValue,
  SignalingContextValue,
  CallContextValue,
  ChatContextValue,
  ConnectionContextValue,
};
