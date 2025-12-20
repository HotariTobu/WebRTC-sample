import { useCallback, useEffect, useRef, useState } from 'react';
import { getMediaConstraints } from '@/config';
import {
  type Result,
  type WebRTCError,
  success,
  failure,
  createWebRTCError,
} from '@/types/result';

interface UseMediaStreamOptions {
  pc: RTCPeerConnection | null;
}

interface UseMediaStreamReturn {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;
  startMedia: (constraints?: MediaStreamConstraints) => Promise<Result<MediaStream, WebRTCError>>;
  stopMedia: () => void;
  toggleAudio: () => void;
  toggleVideo: () => void;
  addTracksToConnection: () => void;
  setRemoteStream: (stream: MediaStream) => void;
  mediaError: string | null;
}

export function useMediaStream({ pc }: UseMediaStreamOptions): UseMediaStreamReturn {
  const localStreamRef = useRef<MediaStream | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [mediaError, setMediaError] = useState<string | null>(null);

  // Start local media capture
  const startMedia = useCallback(
    async (
      constraints: MediaStreamConstraints = getMediaConstraints()
    ): Promise<Result<MediaStream, WebRTCError>> => {
      try {
        setMediaError(null);
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        localStreamRef.current = stream;
        setLocalStream(stream);
        setIsAudioEnabled(true);
        setIsVideoEnabled(true);
        return success(stream);
      } catch (error) {
        const err = error as Error;
        let code: WebRTCError['code'] = 'UNKNOWN_ERROR';
        let message = 'Failed to access media devices';

        switch (err.name) {
          case 'NotAllowedError':
            code = 'MEDIA_ACCESS_DENIED';
            message = 'Camera/microphone permission denied';
            break;
          case 'NotFoundError':
            code = 'MEDIA_NOT_FOUND';
            message = 'No camera or microphone found';
            break;
          case 'NotReadableError':
            code = 'MEDIA_IN_USE';
            message = 'Camera/microphone already in use';
            break;
          case 'OverconstrainedError':
            code = 'MEDIA_CONSTRAINTS_ERROR';
            message = 'Media constraints cannot be satisfied';
            break;
        }

        setMediaError(message);
        console.error('Media error:', err);
        return failure(createWebRTCError(code, message, err));
      }
    },
    []
  );

  // Stop all local media tracks
  const stopMedia = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      localStreamRef.current = null;
      setLocalStream(null);
    }
  }, []);

  // Toggle audio on/off
  const toggleAudio = useCallback(() => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      audioTracks.forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsAudioEnabled((prev) => !prev);
    }
  }, []);

  // Toggle video on/off
  const toggleVideo = useCallback(() => {
    if (localStreamRef.current) {
      const videoTracks = localStreamRef.current.getVideoTracks();
      videoTracks.forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsVideoEnabled((prev) => !prev);
    }
  }, []);

  // Add local tracks to peer connection
  const addTracksToConnection = useCallback(() => {
    if (!pc || !localStreamRef.current) return;

    localStreamRef.current.getTracks().forEach((track) => {
      pc.addTrack(track, localStreamRef.current!);
    });
  }, [pc]);

  // Set remote stream from track event
  const handleSetRemoteStream = useCallback((stream: MediaStream) => {
    setRemoteStream(stream);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
      }
    };
  }, []);

  return {
    localStream,
    remoteStream,
    isAudioEnabled,
    isVideoEnabled,
    startMedia,
    stopMedia,
    toggleAudio,
    toggleVideo,
    addTracksToConnection,
    setRemoteStream: handleSetRemoteStream,
    mediaError,
  };
}
