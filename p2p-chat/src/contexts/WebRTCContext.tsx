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
import { useWebRTC } from '@/hooks/useWebRTC';
import { useDataChannel } from '@/hooks/useDataChannel';
import { useMediaStream } from '@/hooks/useMediaStream';
import { useSignaling } from '@/hooks/useSignaling';
import { useManualSignaling } from '@/hooks/useManualSignaling';
import { usePerfectNegotiation } from '@/hooks/usePerfectNegotiation';
import type { ChatMessage, SignalingMessage, SignalingMode, ConnectionState } from '@/types/signaling';

interface WebRTCContextValue {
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
  startMedia: () => Promise<MediaStream | null>;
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
  addRemoteCandidate: (candidateJson: string) => Promise<boolean>;

  // Incoming call
  incomingCall: { from: string; sdp: RTCSessionDescriptionInit } | null;
  acceptCall: () => Promise<void>;
  rejectCall: () => void;
}

const WebRTCContext = createContext<WebRTCContextValue | null>(null);

function generatePeerId(): string {
  return `peer-${Math.random().toString(36).substring(2, 8)}`;
}

export function WebRTCProvider({ children }: { children: ReactNode }) {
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
  const isCallingRef = useRef(false); // Suppress negotiation during initial call setup

  // Keep refs in sync with state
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

  // Refs for callbacks that need to access latest state
  const perfectNegotiationRef = useRef<ReturnType<typeof usePerfectNegotiation> | null>(null);
  const hangUpRef = useRef<() => void>(() => {});

  // WebRTC core
  const webrtc = useWebRTC({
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
      console.log('[onNegotiationNeeded] Triggered, isAnswering:', isAnsweringRef.current, 'isCalling:', isCallingRef.current, 'remotePeerId:', remotePeerIdRef.current);
      // Skip negotiation if we're in the middle of calling or answering
      // (adding tracks during setup triggers this, but we handle SDP manually)
      if (isAnsweringRef.current || isCallingRef.current) {
        console.log('[onNegotiationNeeded] Skipped - currently', isAnsweringRef.current ? 'answering' : 'calling');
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
      console.log('[Signaling] Received message:', message.type, 'from:', 'from' in message ? message.from : 'N/A');
      switch (message.type) {
        case 'video-offer': {
          const currentPc = webrtc.getPc();
          // If we already have a PC with this peer, handle via Perfect Negotiation (renegotiation)
          // Otherwise, show Accept button for initial call
          if (currentPc && currentPc.signalingState !== 'closed') {
            console.log('[Signaling] Handling video offer via Perfect Negotiation (renegotiation)');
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
          console.log('[Signaling] Handling video answer, PC state:', webrtc.getPc()?.signalingState);
          perfectNegotiationRef.current?.handleSignalingMessage({
            description: message.sdp,
          });
          break;
        case 'new-ice-candidate': {
          const currentPc = webrtc.getPc();
          // Queue ICE candidates if PC doesn't exist yet
          if (!currentPc || currentPc.signalingState === 'closed') {
            console.log('[Signaling] Queuing ICE candidate (no PC yet)');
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
      // Add any pending ICE candidates
      pendingCandidatesRef.current.forEach((candidate) => {
        webrtc.pc?.addIceCandidate(candidate);
      });
      pendingCandidatesRef.current = [];
    },
  });

  // Wrapper for manual generateOffer that creates connection first
  const manualGenerateOffer = useCallback(async (): Promise<string | null> => {
    try {
      setManualIsGathering(true);

      // Create peer connection if needed
      let pc = webrtc.getPc();
      if (!pc || pc.signalingState === 'closed') {
        pc = webrtc.createConnection();
        dataChannel.createChannel(pc);
      }

      // Start media and add tracks
      const stream = await media.startMedia();
      if (stream) {
        const senders = pc.getSenders();
        stream.getTracks().forEach((track) => {
          // Only add track if not already added
          const alreadyAdded = senders.some((s) => s.track === track);
          if (!alreadyAdded) {
            pc!.addTrack(track, stream);
          }
        });
      }

      // Generate offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // Wait for ICE gathering
      await new Promise<void>((resolve) => {
        if (pc!.iceGatheringState === 'complete') {
          resolve();
          return;
        }
        const timeout = setTimeout(resolve, 5000);
        const checkState = () => {
          if (pc!.iceGatheringState === 'complete') {
            clearTimeout(timeout);
            pc!.removeEventListener('icegatheringstatechange', checkState);
            resolve();
          }
        };
        pc!.addEventListener('icegatheringstatechange', checkState);
      });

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

  // Wrapper for manual generateAnswer that creates connection first
  const manualGenerateAnswer = useCallback(async (): Promise<string | null> => {
    try {
      setManualIsGathering(true);

      // Create peer connection if needed
      let pc = webrtc.getPc();
      if (!pc || pc.signalingState === 'closed') {
        pc = webrtc.createConnection();
      }

      // Start media and add tracks
      const stream = await media.startMedia();
      if (stream) {
        const senders = pc.getSenders();
        stream.getTracks().forEach((track) => {
          const alreadyAdded = senders.some((s) => s.track === track);
          if (!alreadyAdded) {
            pc!.addTrack(track, stream);
          }
        });
      }

      // Generate answer (remote description must already be set)
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      // Wait for ICE gathering
      await new Promise<void>((resolve) => {
        if (pc!.iceGatheringState === 'complete') {
          resolve();
          return;
        }
        const timeout = setTimeout(resolve, 5000);
        const checkState = () => {
          if (pc!.iceGatheringState === 'complete') {
            clearTimeout(timeout);
            pc!.removeEventListener('icegatheringstatechange', checkState);
            resolve();
          }
        };
        pc!.addEventListener('icegatheringstatechange', checkState);
      });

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

  // Wrapper for applyRemoteSDP that creates connection first
  const manualApplyRemoteSDP = useCallback(async (sdpJson: string): Promise<boolean> => {
    try {
      // Create peer connection if needed
      let pc = webrtc.getPc();
      if (!pc || pc.signalingState === 'closed') {
        pc = webrtc.createConnection();
      }

      const sdp = JSON.parse(sdpJson) as RTCSessionDescriptionInit;
      await pc.setRemoteDescription(sdp);

      // Add any pending ICE candidates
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

  // Perfect negotiation (WebSocket mode)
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

  // Connect to signaling server
  const connectToSignalingServer = useCallback(
    (peerId: string) => {
      signaling.connect(peerId);
    },
    [signaling]
  );

  // Disconnect from signaling server
  const disconnectFromSignalingServer = useCallback(() => {
    signaling.disconnect();
  }, [signaling]);

  // Start a call to a remote peer
  const callPeer = useCallback(
    async (targetPeerId: string) => {
      console.log('[callPeer] Starting call to:', targetPeerId);
      isCallingRef.current = true;

      try {
        setRemotePeerId(targetPeerId);
        remotePeerIdRef.current = targetPeerId; // Immediately set ref too

        // Create peer connection
        console.log('[callPeer] Creating peer connection');
        const pc = webrtc.createConnection();
        console.log('[callPeer] PC created, signalingState:', pc.signalingState);

        // Create data channel with the new PC
        console.log('[callPeer] Creating data channel');
        dataChannel.createChannel(pc);

        // Start media and add tracks
        console.log('[callPeer] Starting media');
        const stream = await media.startMedia();
        if (stream) {
          console.log('[callPeer] Adding tracks:', stream.getTracks().length);
          stream.getTracks().forEach((track) => {
            pc.addTrack(track, stream);
          });
        }

        // Create and send offer manually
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
    console.log('[answerCall] Starting, incomingCall:', currentIncomingCall);
    if (!currentIncomingCall) return;

    // Set flag to prevent onnegotiationneeded from creating an offer
    isAnsweringRef.current = true;
    console.log('[answerCall] isAnsweringRef set to true');

    try {
      // Create peer connection
      console.log('[answerCall] Creating peer connection');
      const pc = webrtc.createConnection();
      console.log('[answerCall] PC created, signalingState:', pc.signalingState);

      // Start media and add tracks
      console.log('[answerCall] Starting media');
      const stream = await media.startMedia();
      if (stream) {
        console.log('[answerCall] Adding tracks:', stream.getTracks().length);
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      }

      // Set remote description (the offer)
      console.log('[answerCall] Setting remote description');
      await pc.setRemoteDescription(currentIncomingCall.sdp);
      console.log('[answerCall] Remote description set, signalingState:', pc.signalingState);

      // Add any queued ICE candidates
      if (pendingCandidatesRef.current.length > 0) {
        console.log('[answerCall] Adding queued ICE candidates:', pendingCandidatesRef.current.length);
        for (const candidate of pendingCandidatesRef.current) {
          await pc.addIceCandidate(candidate);
        }
        pendingCandidatesRef.current = [];
      }

      // Create and send answer
      console.log('[answerCall] Creating answer');
      const answer = await pc.createAnswer();
      console.log('[answerCall] Setting local description');
      await pc.setLocalDescription(answer);
      console.log('[answerCall] Local description set, signalingState:', pc.signalingState);

      if (pc.localDescription) {
        console.log('[answerCall] Sending answer to:', currentIncomingCall.from);
        signaling.sendAnswer(currentIncomingCall.from, pc.localDescription);
      }

      setIncomingCall(null);
      console.log('[answerCall] Complete');
    } catch (err) {
      console.error('[answerCall] Failed to answer call:', err);
    } finally {
      isAnsweringRef.current = false;
      console.log('[answerCall] isAnsweringRef set to false');
    }
  }, [webrtc, media, signaling]);

  // Accept call (alias for answerCall)
  const acceptCall = useCallback(async () => {
    await answerCall();
  }, [answerCall]);

  // Reject incoming call
  const rejectCall = useCallback(() => {
    if (incomingCall) {
      signaling.sendHangUp(incomingCall.from);
    }
    setIncomingCall(null);
    setRemotePeerId(null);
  }, [incomingCall, signaling]);

  // Hang up the call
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

  const value: WebRTCContextValue = {
    // Connection state
    connectionState: webrtc.connectionState,
    isConnected: webrtc.isConnected,
    signalingMode,
    setSignalingMode,

    // Peer info
    localPeerId,
    remotePeerId,
    remotePeers: signaling.remotePeers,

    // Signaling
    isSignalingConnected: signaling.isConnected,
    connectToSignalingServer,
    disconnectFromSignalingServer,

    // Connection
    callPeer,
    answerCall,
    hangUp,

    // Media
    localStream: media.localStream,
    remoteStream: media.remoteStream,
    isAudioEnabled: media.isAudioEnabled,
    isVideoEnabled: media.isVideoEnabled,
    startMedia: media.startMedia,
    stopMedia: media.stopMedia,
    toggleAudio: media.toggleAudio,
    toggleVideo: media.toggleVideo,
    mediaError: media.mediaError,

    // Chat
    messages: dataChannel.messages,
    sendMessage: dataChannel.sendMessage,
    clearMessages: dataChannel.clearMessages,

    // Manual signaling
    localSDP: manualLocalSDP,
    iceCandidates: manualSignaling.iceCandidates,
    isGathering: manualIsGathering,
    generateOffer: manualGenerateOffer,
    generateAnswer: manualGenerateAnswer,
    applyRemoteSDP: manualApplyRemoteSDP,
    addRemoteCandidate: manualSignaling.addRemoteCandidate,

    // Incoming call
    incomingCall,
    acceptCall,
    rejectCall,
  };

  return <WebRTCContext.Provider value={value}>{children}</WebRTCContext.Provider>;
}

export function useWebRTCContext() {
  const context = useContext(WebRTCContext);
  if (!context) {
    throw new Error('useWebRTCContext must be used within a WebRTCProvider');
  }
  return context;
}
