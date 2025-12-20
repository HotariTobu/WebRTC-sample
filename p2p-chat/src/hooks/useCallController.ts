import { useCallback, useRef, useState } from 'react';
import { addTracksWithDeduplication, loggers } from '@/utils';
import { useLatestRef } from './useLatestRef';
import type { Result, WebRTCError } from '@/types/result';

const log = loggers.callPeer;

interface IncomingCall {
  from: string;
  sdp: RTCSessionDescriptionInit;
}

interface UseCallControllerOptions {
  /** Create new peer connection */
  createConnection: () => RTCPeerConnection;
  /** Close peer connection */
  closeConnection: () => void;
  /** Create data channel on peer connection */
  createDataChannel: (pc: RTCPeerConnection) => void;
  /** Clear data channel messages */
  clearMessages: () => void;
  /** Start media and get stream */
  startMedia: () => Promise<Result<MediaStream, WebRTCError>>;
  /** Stop media */
  stopMedia: () => void;
  /** Send offer via signaling */
  sendOffer: (target: string, sdp: RTCSessionDescriptionInit) => void;
  /** Send answer via signaling */
  sendAnswer: (target: string, sdp: RTCSessionDescriptionInit) => void;
  /** Send hang up via signaling */
  sendHangUp: (target: string) => void;
  /** Pending ICE candidates ref */
  pendingCandidatesRef: React.MutableRefObject<RTCIceCandidateInit[]>;
  /** Current signaling mode */
  signalingMode: 'websocket' | 'manual';
  /** Clear manual signaling state */
  clearManualState: () => void;
}

interface UseCallControllerReturn {
  /** Current remote peer ID */
  remotePeerId: string | null;
  /** Set remote peer ID */
  setRemotePeerId: (id: string | null) => void;
  /** Remote peer ID ref for callbacks */
  remotePeerIdRef: React.MutableRefObject<string | null>;
  /** Current incoming call */
  incomingCall: IncomingCall | null;
  /** Set incoming call */
  setIncomingCall: (call: IncomingCall | null) => void;
  /** Incoming call ref for callbacks */
  incomingCallRef: React.MutableRefObject<IncomingCall | null>;
  /** Whether currently answering a call */
  isAnsweringRef: React.MutableRefObject<boolean>;
  /** Whether currently calling a peer */
  isCallingRef: React.MutableRefObject<boolean>;
  /** Start a call to a peer */
  callPeer: (targetPeerId: string) => Promise<void>;
  /** Answer an incoming call */
  answerCall: () => Promise<void>;
  /** Accept incoming call (alias for answerCall) */
  acceptCall: () => Promise<void>;
  /** Reject incoming call */
  rejectCall: () => void;
  /** Hang up current call */
  hangUp: () => void;
}

/**
 * Controller hook for WebSocket-based call management.
 * Handles call initiation, answering, and termination.
 */
export function useCallController({
  createConnection,
  closeConnection,
  createDataChannel,
  clearMessages,
  startMedia,
  stopMedia,
  sendOffer,
  sendAnswer,
  sendHangUp,
  pendingCandidatesRef,
  signalingMode,
  clearManualState,
}: UseCallControllerOptions): UseCallControllerReturn {
  const [remotePeerId, setRemotePeerId] = useState<string | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);

  // Refs to avoid stale closures
  const remotePeerIdRef = useRef<string | null>(null);
  const incomingCallRef = useLatestRef(incomingCall);
  const isAnsweringRef = useRef(false);
  const isCallingRef = useRef(false);

  // Inline sync for remotePeerIdRef
  remotePeerIdRef.current = remotePeerId;

  // Start a call
  const callPeer = useCallback(
    async (targetPeerId: string) => {
      log.info('Starting call to:', targetPeerId);
      isCallingRef.current = true;

      try {
        setRemotePeerId(targetPeerId);
        remotePeerIdRef.current = targetPeerId;

        log.debug('Creating peer connection');
        const pc = createConnection();

        log.debug('Creating data channel');
        createDataChannel(pc);

        log.debug('Starting media');
        const mediaResult = await startMedia();
        if (mediaResult.success) {
          const stream = mediaResult.data;
          log.debug('Adding tracks:', stream.getTracks().length);
          addTracksWithDeduplication(pc, stream);
        }

        log.debug('Creating offer');
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        log.debug('Sending offer');
        sendOffer(targetPeerId, pc.localDescription!);

        log.info('Call started');
      } finally {
        isCallingRef.current = false;
      }
    },
    [createConnection, createDataChannel, startMedia, sendOffer]
  );

  // Answer an incoming call
  const answerCall = useCallback(async () => {
    const currentIncomingCall = incomingCallRef.current;
    log.info('Answering call');
    if (!currentIncomingCall) return;

    isAnsweringRef.current = true;

    try {
      log.debug('Creating peer connection');
      const pc = createConnection();

      log.debug('Starting media');
      const mediaResult = await startMedia();
      if (mediaResult.success) {
        const stream = mediaResult.data;
        log.debug('Adding tracks:', stream.getTracks().length);
        addTracksWithDeduplication(pc, stream);
      }

      log.debug('Setting remote description');
      await pc.setRemoteDescription(currentIncomingCall.sdp);

      if (pendingCandidatesRef.current.length > 0) {
        log.debug('Adding queued ICE candidates');
        for (const candidate of pendingCandidatesRef.current) {
          await pc.addIceCandidate(candidate);
        }
        pendingCandidatesRef.current = [];
      }

      log.debug('Creating answer');
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      if (pc.localDescription) {
        log.debug('Sending answer');
        sendAnswer(currentIncomingCall.from, pc.localDescription);
      }

      setIncomingCall(null);
      log.info('Call answered');
    } catch (err) {
      log.error('Failed to answer call', err);
    } finally {
      isAnsweringRef.current = false;
    }
  // incomingCallRef is intentionally excluded - useLatestRef ensures latest value
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createConnection, startMedia, pendingCandidatesRef, sendAnswer]);

  // Accept call (alias)
  const acceptCall = useCallback(async () => {
    await answerCall();
  }, [answerCall]);

  // Reject call
  const rejectCall = useCallback(() => {
    if (incomingCall) {
      sendHangUp(incomingCall.from);
    }
    setIncomingCall(null);
    setRemotePeerId(null);
  }, [incomingCall, sendHangUp]);

  // Hang up
  const hangUp = useCallback(() => {
    if (remotePeerId && signalingMode === 'websocket') {
      sendHangUp(remotePeerId);
    }

    stopMedia();
    closeConnection();
    clearMessages();
    clearManualState();
    setRemotePeerId(null);
    setIncomingCall(null);
  }, [remotePeerId, signalingMode, sendHangUp, stopMedia, closeConnection, clearMessages, clearManualState]);

  return {
    remotePeerId,
    setRemotePeerId,
    remotePeerIdRef,
    incomingCall,
    setIncomingCall,
    incomingCallRef,
    isAnsweringRef,
    isCallingRef,
    callPeer,
    answerCall,
    acceptCall,
    rejectCall,
    hangUp,
  };
}
