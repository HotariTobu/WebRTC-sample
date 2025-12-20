import { useCallback } from 'react';
import { addTracksWithDeduplication, removeAllTracks } from '@/utils';

interface UseTracksManagerReturn {
  addTracks: (pc: RTCPeerConnection, stream: MediaStream) => void;
  removeTracks: (pc: RTCPeerConnection) => void;
}

export function useTracksManager(): UseTracksManagerReturn {
  const addTracks = useCallback(
    (pc: RTCPeerConnection, stream: MediaStream): void => {
      addTracksWithDeduplication(pc, stream);
    },
    []
  );

  const removeTracks = useCallback((pc: RTCPeerConnection): void => {
    removeAllTracks(pc);
  }, []);

  return {
    addTracks,
    removeTracks,
  };
}
