import { useCallback } from 'react';
import { useAtom, useAtomValue } from 'jotai';
import {
  localStreamAtom,
  remoteStreamAtom,
  isVideoEnabledAtom,
  isAudioEnabledAtom,
  isCameraActiveAtom,
} from '@/atoms';
import { DEFAULT_MEDIA_CONSTRAINTS } from '@/config';
import { loggers } from '@/utils';

const log = loggers.media;

export function useMediaStream() {
  const [localStream, setLocalStream] = useAtom(localStreamAtom);
  const remoteStream = useAtomValue(remoteStreamAtom);
  const [isVideoEnabled, setIsVideoEnabled] = useAtom(isVideoEnabledAtom);
  const [isAudioEnabled, setIsAudioEnabled] = useAtom(isAudioEnabledAtom);
  const [isCameraActive, setIsCameraActive] = useAtom(isCameraActiveAtom);

  // Start local media stream
  const startLocalStream = useCallback(
    async (constraints = DEFAULT_MEDIA_CONSTRAINTS) => {
      try {
        log.info('Starting local stream with constraints:', constraints);
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        setLocalStream(stream);
        setIsCameraActive(true);
        setIsVideoEnabled(true);
        setIsAudioEnabled(true);
        log.info('Local stream started successfully');
        return stream;
      } catch (err) {
        log.error('Failed to start local stream:', err);
        throw err;
      }
    },
    [setLocalStream, setIsCameraActive, setIsVideoEnabled, setIsAudioEnabled]
  );

  // Stop local media stream
  const stopLocalStream = useCallback(() => {
    if (localStream) {
      log.info('Stopping local stream');
      localStream.getTracks().forEach((track) => track.stop());
      setLocalStream(null);
      setIsCameraActive(false);
    }
  }, [localStream, setLocalStream, setIsCameraActive]);

  // Toggle video
  const toggleVideo = useCallback(() => {
    if (localStream) {
      const videoTracks = localStream.getVideoTracks();
      const newState = !isVideoEnabled;
      videoTracks.forEach((track) => {
        track.enabled = newState;
      });
      setIsVideoEnabled(newState);
      log.debug('Video toggled:', newState);
    }
  }, [localStream, isVideoEnabled, setIsVideoEnabled]);

  // Toggle audio
  const toggleAudio = useCallback(() => {
    if (localStream) {
      const audioTracks = localStream.getAudioTracks();
      const newState = !isAudioEnabled;
      audioTracks.forEach((track) => {
        track.enabled = newState;
      });
      setIsAudioEnabled(newState);
      log.debug('Audio toggled:', newState);
    }
  }, [localStream, isAudioEnabled, setIsAudioEnabled]);

  return {
    localStream,
    remoteStream,
    isVideoEnabled,
    isAudioEnabled,
    isCameraActive,
    startLocalStream,
    stopLocalStream,
    toggleVideo,
    toggleAudio,
  };
}
