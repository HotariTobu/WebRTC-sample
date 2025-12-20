import {
  createContext,
  useContext,
  type ReactNode,
} from 'react';
import { useMediaStream } from '@/hooks/useMediaStream';
import type { Result, WebRTCError } from '@/types/result';

interface MediaContextValue {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;
  startMedia: (constraints?: MediaStreamConstraints) => Promise<Result<MediaStream, WebRTCError>>;
  stopMedia: () => void;
  toggleAudio: () => void;
  toggleVideo: () => void;
  setRemoteStream: (stream: MediaStream) => void;
  mediaError: string | null;
}

const MediaContext = createContext<MediaContextValue | null>(null);

interface MediaProviderProps {
  children: ReactNode;
  pc: RTCPeerConnection | null;
}

export function MediaProvider({ children, pc }: MediaProviderProps) {
  const media = useMediaStream({ pc });

  const value: MediaContextValue = {
    localStream: media.localStream,
    remoteStream: media.remoteStream,
    isAudioEnabled: media.isAudioEnabled,
    isVideoEnabled: media.isVideoEnabled,
    startMedia: media.startMedia,
    stopMedia: media.stopMedia,
    toggleAudio: media.toggleAudio,
    toggleVideo: media.toggleVideo,
    setRemoteStream: media.setRemoteStream,
    mediaError: media.mediaError,
  };

  return (
    <MediaContext.Provider value={value}>{children}</MediaContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMediaContext() {
  const context = useContext(MediaContext);
  if (!context) {
    throw new Error('useMediaContext must be used within a MediaProvider');
  }
  return context;
}
