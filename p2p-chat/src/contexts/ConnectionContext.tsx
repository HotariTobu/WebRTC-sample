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
import { generatePeerId, addTracksWithDeduplication, waitForIceGathering } from '@/utils';
import type { ChatMessage, SignalingMessage, SignalingMode, ConnectionState } from '@/types/signaling';
import type { Result, WebRTCError } from '@/types/result';

interface ConnectionContextValue {
  // Connection state
  connectionState: ConnectionState;
  isConnected: boolean;
  signalingMode: SignalingMode;
  setSignalingMode: (mode: SignalingMode) => void;

  // Peer info
  localPeerId: string;
  remotePeerId: string | null;
  remotePeers: string[];

  // Signaling
  isSignalingConnected: boolean;
  connectToSignalingServer: (peerId: string) => void;
  disconnectFromSignalingServer: () => void;

  // Connection
  callPeer: (remotePeerId: string) => Promise<void>;
  answerCall: () => Promise<void>;
  hangUp: () => void;

  // Media
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;
  startMedia: () => Promise<Result<MediaStream, WebRTCError>>;
  stopMedia: () => void;
  toggleAudio: () => void;
  toggleVideo: () => void;
  mediaError: string | null;

  // Chat
  messages: ChatMessage[];
  sendMessage: (content: string) => void;
  clearMessages: () => void;

  // Manual signaling
  localSDP: string;
  iceCandidates: RTCIceCandidateInit[];
  isGathering: boolean;
  generateOffer: () => Promise<string | null>;
  generateAnswer: () => Promise<string | null>;
  applyRemoteSDP: (sdp: string) => Promise<boolean>;
  addRemoteCandidate: (candidateJson: string) => Promise<Result<void, WebRTCError>>;

  // Incoming call
  incomingCall: { from: string; sdp: RTCSessionDescriptionInit } | null;
  acceptCall: () => Promise<void>;
  rejectCall: () => void;
}

const ConnectionContext = createContext<ConnectionContextValue | null>(null);

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [signalingMode, setSignalingMode] = useState<SignalingMode>('websocket');
  const [localPeerId] = useState(generatePeerId);
  const [remotePeerId, setRemotePeerId] = useState<string | null>(null);
  const [incomingCall, setIncomingCall] = useState<{
    from: string;
    sdp: RTCSessionDescriptionInit;
  } | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  // Manual signaling state
  const [manualLocalSDP, setManualLocalSDP] = useState('');
  const [manualIsGathering, setManualIsGathering] = useState(false);

  // Refs to avoid stale closures
  const remotePeerIdRef = useRef<string | null>(null);
  const incomingCallRef = useRef<{ from: string; sdp: RTCSessionDescriptionInit } | null>(null);
  const isAnsweringRef = useRef(false);
  const isCallingRef = useRef(false);

  useEffect(() => {
    remotePeerIdRef.current = remotePeerId;
  }, [remotePeerId]);

  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  // Determine polite role based on peer ID comparison
  const polite = useMemo(
    () => (remotePeerId ? localPeerId < remotePeerId : true),
    [localPeerId, remotePeerId]
  );

  // Refs for callbacks
  const perfectNegotiationRef = useRef<ReturnType<typeof usePerfectNegotiation> | null>(null);
  const hangUpRef = useRef<() => void>(() => {});

  // WebRTC core
  const webrtc = usePeerConnection({
    onTrack: (event) => {
      if (event.streams[0]) {
        media.setRemoteStream(event.streams[0]);
      }
    },
    onDataChannel: (event) => {
      dataChannel.setChannel(event.channel);
    },
    onIceCandidate: (candidate) => {
      const currentRemotePeerId = remotePeerIdRef.current;
      if (candidate && currentRemotePeerId) {
        if (signalingMode === 'websocket') {
          signaling.sendIceCandidate(currentRemotePeerId, candidate.toJSON());
        } else {
          manualSignaling.collectIceCandidate(candidate);
        }
      }
    },
    onNegotiationNeeded: () => {
      console.log('[onNegotiationNeeded] Triggered, isAnswering:', isAnsweringRef.current, 'isCalling:', isCallingRef.current);
      if (isAnsweringRef.current || isCallingRef.current) {
        console.log('[onNegotiationNeeded] Skipped');
        return;
      }
      if (signalingMode === 'websocket' && remotePeerIdRef.current) {
        console.log('[onNegotiationNeeded] Calling handleNegotiationNeeded');
        perfectNegotiation.handleNegotiationNeeded();
      }
    },
  });

  // Signaling (WebSocket mode)
  const signaling = useSignaling({
    onMessage: (message: SignalingMessage) => {
      console.log('[Signaling] Received message:', message.type);
      switch (message.type) {
        case 'video-offer': {
          const currentPc = webrtc.getPc();
          if (currentPc && currentPc.signalingState !== 'closed') {
            console.log('[Signaling] Handling via Perfect Negotiation');
            perfectNegotiationRef.current?.handleSignalingMessage({
              description: message.sdp,
            });
          } else {
            console.log('[Signaling] Setting incoming call from:', message.from);
            setIncomingCall({ from: message.from, sdp: message.sdp });
            setRemotePeerId(message.from);
          }
          break;
        }
        case 'video-answer':
          console.log('[Signaling] Handling video answer');
          perfectNegotiationRef.current?.handleSignalingMessage({
            description: message.sdp,
          });
          break;
        case 'new-ice-candidate': {
          const currentPc = webrtc.getPc();
          if (!currentPc || currentPc.signalingState === 'closed') {
            console.log('[Signaling] Queuing ICE candidate');
            pendingCandidatesRef.current.push(message.candidate);
          } else {
            console.log('[Signaling] Handling ICE candidate');
            perfectNegotiationRef.current?.handleSignalingMessage({
              candidate: message.candidate,
            });
          }
          break;
        }
        case 'hang-up':
          console.log('[Signaling] Handling hang-up');
          hangUpRef.current();
          break;
      }
    },
    onPeerJoined: (peerId) => {
      console.log('Peer joined:', peerId);
    },
    onPeerLeft: (peerId) => {
      console.log('Peer left:', peerId);
      if (peerId === remotePeerId) {
        hangUpRef.current();
      }
    },
    onError: (error) => {
      console.error('Signaling error:', error);
    },
  });

  // Data channel
  const dataChannel = useDataChannel({
    pc: webrtc.pc,
  });

  // Media stream
  const media = useMediaStream({
    pc: webrtc.pc,
  });

  // Manual signaling
  const manualSignaling = useManualSignaling({
    pc: webrtc.pc,
    onRemoteDescriptionSet: () => {
      pendingCandidatesRef.current.forEach((candidate) => {
        webrtc.pc?.addIceCandidate(candidate);
      });
      pendingCandidatesRef.current = [];
    },
  });

  // Manual generateOffer wrapper
  const manualGenerateOffer = useCallback(async (): Promise<string | null> => {
    try {
      setManualIsGathering(true);

      let pc = webrtc.getPc();
      if (!pc || pc.signalingState === 'closed') {
        pc = webrtc.createConnection();
        dataChannel.createChannel(pc);
      }

      const mediaResult = await media.startMedia();
      if (mediaResult.success) {
        addTracksWithDeduplication(pc, mediaResult.data);
      }

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      await waitForIceGathering(pc);

      const sdpJson = JSON.stringify(pc.localDescription);
      setManualLocalSDP(sdpJson);
      setManualIsGathering(false);
      return sdpJson;
    } catch (err) {
      console.error('Failed to generate offer:', err);
      setManualIsGathering(false);
      return null;
    }
  }, [webrtc, dataChannel, media]);

  // Manual generateAnswer wrapper
  const manualGenerateAnswer = useCallback(async (): Promise<string | null> => {
    try {
      setManualIsGathering(true);

      let pc = webrtc.getPc();
      if (!pc || pc.signalingState === 'closed') {
        pc = webrtc.createConnection();
      }

      const mediaResult = await media.startMedia();
      if (mediaResult.success) {
        addTracksWithDeduplication(pc, mediaResult.data);
      }

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      await waitForIceGathering(pc);

      const sdpJson = JSON.stringify(pc.localDescription);
      setManualLocalSDP(sdpJson);
      setManualIsGathering(false);
      return sdpJson;
    } catch (err) {
      console.error('Failed to generate answer:', err);
      setManualIsGathering(false);
      return null;
    }
  }, [webrtc, media]);

  // Manual applyRemoteSDP wrapper
  const manualApplyRemoteSDP = useCallback(async (sdpJson: string): Promise<boolean> => {
    try {
      let pc = webrtc.getPc();
      if (!pc || pc.signalingState === 'closed') {
        pc = webrtc.createConnection();
      }

      const sdp = JSON.parse(sdpJson) as RTCSessionDescriptionInit;
      await pc.setRemoteDescription(sdp);

      pendingCandidatesRef.current.forEach((candidate) => {
        pc!.addIceCandidate(candidate);
      });
      pendingCandidatesRef.current = [];

      return true;
    } catch (err) {
      console.error('Failed to apply remote SDP:', err);
      return false;
    }
  }, [webrtc]);

  // Perfect negotiation
  const sendSignalingMessage = useCallback(
    (msg: { description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }) => {
      if (!remotePeerId) return;

      if (msg.description) {
        if (msg.description.type === 'offer') {
          signaling.sendOffer(remotePeerId, msg.description);
        } else if (msg.description.type === 'answer') {
          signaling.sendAnswer(remotePeerId, msg.description);
        }
      } else if (msg.candidate) {
        signaling.sendIceCandidate(remotePeerId, msg.candidate);
      }
    },
    [remotePeerId, signaling]
  );

  const perfectNegotiation = usePerfectNegotiation({
    getPc: webrtc.getPc,
    polite,
    sendSignalingMessage,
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

  // Start a call
  const callPeer = useCallback(
    async (targetPeerId: string) => {
      console.log('[callPeer] Starting call to:', targetPeerId);
      isCallingRef.current = true;

      try {
        setRemotePeerId(targetPeerId);
        remotePeerIdRef.current = targetPeerId;

        console.log('[callPeer] Creating peer connection');
        const pc = webrtc.createConnection();

        console.log('[callPeer] Creating data channel');
        dataChannel.createChannel(pc);

        console.log('[callPeer] Starting media');
        const mediaResult = await media.startMedia();
        if (mediaResult.success) {
          const stream = mediaResult.data;
          console.log('[callPeer] Adding tracks:', stream.getTracks().length);
          stream.getTracks().forEach((track) => {
            pc.addTrack(track, stream);
          });
        }

        console.log('[callPeer] Creating offer');
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        console.log('[callPeer] Sending offer');
        signaling.sendOffer(targetPeerId, pc.localDescription!);

        console.log('[callPeer] Complete');
      } finally {
        isCallingRef.current = false;
      }
    },
    [webrtc, dataChannel, media, signaling]
  );

  // Answer an incoming call
  const answerCall = useCallback(async () => {
    const currentIncomingCall = incomingCallRef.current;
    console.log('[answerCall] Starting');
    if (!currentIncomingCall) return;

    isAnsweringRef.current = true;
    console.log('[answerCall] isAnsweringRef set to true');

    try {
      console.log('[answerCall] Creating peer connection');
      const pc = webrtc.createConnection();

      console.log('[answerCall] Starting media');
      const mediaResult = await media.startMedia();
      if (mediaResult.success) {
        const stream = mediaResult.data;
        console.log('[answerCall] Adding tracks:', stream.getTracks().length);
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      }

      console.log('[answerCall] Setting remote description');
      await pc.setRemoteDescription(currentIncomingCall.sdp);

      if (pendingCandidatesRef.current.length > 0) {
        console.log('[answerCall] Adding queued ICE candidates');
        for (const candidate of pendingCandidatesRef.current) {
          await pc.addIceCandidate(candidate);
        }
        pendingCandidatesRef.current = [];
      }

      console.log('[answerCall] Creating answer');
      const answer = await pc.createAnswer();
      console.log('[answerCall] Setting local description');
      await pc.setLocalDescription(answer);

      if (pc.localDescription) {
        console.log('[answerCall] Sending answer');
        signaling.sendAnswer(currentIncomingCall.from, pc.localDescription);
      }

      setIncomingCall(null);
      console.log('[answerCall] Complete');
    } catch (err) {
      console.error('[answerCall] Failed:', err);
    } finally {
      isAnsweringRef.current = false;
      console.log('[answerCall] isAnsweringRef set to false');
    }
  }, [webrtc, media, signaling]);

  const acceptCall = useCallback(async () => {
    await answerCall();
  }, [answerCall]);

  const rejectCall = useCallback(() => {
    if (incomingCall) {
      signaling.sendHangUp(incomingCall.from);
    }
    setIncomingCall(null);
    setRemotePeerId(null);
  }, [incomingCall, signaling]);

  const hangUp = useCallback(() => {
    if (remotePeerId && signalingMode === 'websocket') {
      signaling.sendHangUp(remotePeerId);
    }

    media.stopMedia();
    webrtc.closeConnection();
    dataChannel.clearMessages();
    manualSignaling.clearState();
    setManualLocalSDP('');
    setManualIsGathering(false);
    setRemotePeerId(null);
    setIncomingCall(null);
  }, [remotePeerId, signalingMode, signaling, media, webrtc, dataChannel, manualSignaling]);

  // Keep refs updated
  useEffect(() => {
    perfectNegotiationRef.current = perfectNegotiation;
  }, [perfectNegotiation]);

  useEffect(() => {
    hangUpRef.current = hangUp;
  }, [hangUp]);

  const value: ConnectionContextValue = {
    connectionState: webrtc.connectionState,
    isConnected: webrtc.isConnected,
    signalingMode,
    setSignalingMode,
    localPeerId,
    remotePeerId,
    remotePeers: signaling.remotePeers,
    isSignalingConnected: signaling.isConnected,
    connectToSignalingServer,
    disconnectFromSignalingServer,
    callPeer,
    answerCall,
    hangUp,
    localStream: media.localStream,
    remoteStream: media.remoteStream,
    isAudioEnabled: media.isAudioEnabled,
    isVideoEnabled: media.isVideoEnabled,
    startMedia: media.startMedia,
    stopMedia: media.stopMedia,
    toggleAudio: media.toggleAudio,
    toggleVideo: media.toggleVideo,
    mediaError: media.mediaError,
    messages: dataChannel.messages,
    sendMessage: dataChannel.sendMessage,
    clearMessages: dataChannel.clearMessages,
    localSDP: manualLocalSDP,
    iceCandidates: manualSignaling.iceCandidates,
    isGathering: manualIsGathering,
    generateOffer: manualGenerateOffer,
    generateAnswer: manualGenerateAnswer,
    applyRemoteSDP: manualApplyRemoteSDP,
    addRemoteCandidate: manualSignaling.addRemoteCandidate,
    incomingCall,
    acceptCall,
    rejectCall,
  };

  return (
    <ConnectionContext.Provider value={value}>
      {children}
    </ConnectionContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useConnectionContext() {
  const context = useContext(ConnectionContext);
  if (!context) {
    throw new Error('useConnectionContext must be used within a ConnectionProvider');
  }
  return context;
}
