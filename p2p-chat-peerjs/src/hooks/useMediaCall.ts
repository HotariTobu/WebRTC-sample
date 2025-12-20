import { useCallback } from 'react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import type { MediaConnection } from 'peerjs';
import {
  peerInstanceAtom,
  mediaConnectionAtom,
  localStreamAtom,
  remoteStreamAtom,
} from '@/atoms';
import { loggers } from '@/utils';

const log = loggers.mediaCall;

export function useMediaCall() {
  const peer = useAtomValue(peerInstanceAtom);
  const localStream = useAtomValue(localStreamAtom);
  const [mediaConnection, setMediaConnection] = useAtom(mediaConnectionAtom);
  const setRemoteStream = useSetAtom(remoteStreamAtom);

  // Setup media connection event handlers
  const setupCallHandlers = useCallback(
    (call: MediaConnection) => {
      call.on('stream', (stream) => {
        log.info('Received remote stream');
        setRemoteStream(stream);
      });

      call.on('close', () => {
        log.info('Media call closed');
        setMediaConnection(null);
        setRemoteStream(null);
      });

      call.on('error', (err) => {
        log.error('Media call error:', err);
      });
    },
    [setMediaConnection, setRemoteStream]
  );

  // Call a remote peer
  const call = useCallback(
    (targetPeerId: string, stream?: MediaStream) => {
      if (!peer) {
        log.error('Peer not initialized');
        return null;
      }

      const mediaStream = stream || localStream;
      if (!mediaStream) {
        log.error('No local stream available');
        return null;
      }

      if (mediaConnection) {
        log.warn('Already in call, closing existing call');
        mediaConnection.close();
      }

      log.info('Calling peer:', targetPeerId);
      const newCall = peer.call(targetPeerId, mediaStream);

      setupCallHandlers(newCall);
      setMediaConnection(newCall);

      return newCall;
    },
    [peer, localStream, mediaConnection, setMediaConnection, setupCallHandlers]
  );

  // Answer an incoming call
  const answer = useCallback(
    (incomingCall: MediaConnection, stream?: MediaStream) => {
      const mediaStream = stream || localStream;
      if (!mediaStream) {
        log.error('No local stream available to answer call');
        return;
      }

      log.info('Answering call from:', incomingCall.peer);
      incomingCall.answer(mediaStream);

      setupCallHandlers(incomingCall);
      setMediaConnection(incomingCall);
    },
    [localStream, setMediaConnection, setupCallHandlers]
  );

  // Hang up the current call
  const hangUp = useCallback(() => {
    if (mediaConnection) {
      log.info('Hanging up call');
      mediaConnection.close();
      setMediaConnection(null);
      setRemoteStream(null);
    }
  }, [mediaConnection, setMediaConnection, setRemoteStream]);

  return {
    mediaConnection,
    isInCall: mediaConnection !== null,
    call,
    answer,
    hangUp,
    setupCallHandlers,
  };
}
