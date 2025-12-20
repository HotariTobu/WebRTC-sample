// Track management utilities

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
      console.log('[trackUtils] Added track:', track.kind);
    } else {
      console.log('[trackUtils] Track already added, skipping:', track.kind);
    }
  });
}

/**
 * Remove all tracks from a PeerConnection.
 */
export function removeAllTracks(pc: RTCPeerConnection): void {
  pc.getSenders().forEach((sender) => {
    if (sender.track) {
      console.log('[trackUtils] Removing track:', sender.track.kind);
      pc.removeTrack(sender);
    }
  });
}
