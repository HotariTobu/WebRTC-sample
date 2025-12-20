import { useCallback, useEffect, useRef, useState } from 'react';

interface UseMediaStreamOptions {
  pc: RTCPeerConnection | null;
}

interface UseMediaStreamReturn {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;
  startMedia: (constraints?: MediaStreamConstraints) => Promise<MediaStream | null>;
  stopMedia: () => void;
  toggleAudio: () => void;
  toggleVideo: () => void;
  addTracksToConnection: () => void;
  setRemoteStream: (stream: MediaStream) => void;
  mediaError: string | null;
}

const DEFAULT_CONSTRAINTS: MediaStreamConstraints = {
  audio: true,
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    facingMode: 'user',
  },
};

export function useMediaStream({ pc }: UseMediaStreamOptions): UseMediaStreamReturn {
  const localStreamRef = useRef<MediaStream | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [mediaError, setMediaError] = useState<string | null>(null);

  // Start local media capture
  const startMedia = useCallback(
    async (constraints: MediaStreamConstraints = DEFAULT_CONSTRAINTS): Promise<MediaStream | null> => {
      try {
        setMediaError(null);
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        localStreamRef.current = stream;
        setLocalStream(stream);
        setIsAudioEnabled(true);
        setIsVideoEnabled(true);
        return stream;
      } catch (error) {
        const err = error as Error;
        let message = 'Failed to access media devices';

        switch (err.name) {
          case 'NotAllowedError':
            message = 'Camera/microphone permission denied';
            break;
          case 'NotFoundError':
            message = 'No camera or microphone found';
            break;
          case 'NotReadableError':
            message = 'Camera/microphone already in use';
            break;
          case 'OverconstrainedError':
            message = 'Media constraints cannot be satisfied';
            break;
        }

        setMediaError(message);
        console.error('Media error:', err);
        return null;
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
