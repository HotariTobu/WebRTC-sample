// Track management utilities

import { loggers } from './logger';

const log = loggers.trackUtils;

/**
 * Stop all tracks in a MediaStream.
 */
export function stopAllTracks(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    track.stop();
    log.debug('Stopped track:', track.kind);
  });
}

/**
 * Add tracks from a MediaStream to a PeerConnection with deduplication.
 * Prevents adding the same track multiple times.
 */
export function addTracksWithDeduplication(
  pc: RTCPeerConnection,
  stream: MediaStream
): void {
  const existingTracks = new Set(
    pc.getSenders().map((sender) => sender.track)
  );

  stream.getTracks().forEach((track) => {
    if (!existingTracks.has(track)) {
      pc.addTrack(track, stream);
      log.debug('Added track:', track.kind);
    } else {
      log.debug('Track already added, skipping:', track.kind);
    }
  });
}

/**
 * Remove all tracks from a PeerConnection.
 */
export function removeAllTracks(pc: RTCPeerConnection): void {
  pc.getSenders().forEach((sender) => {
    if (sender.track) {
      log.debug('Removing track:', sender.track.kind);
      pc.removeTrack(sender);
    }
  });
}
