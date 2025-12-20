import type { MediaConstraints } from '@/types';

// Default media constraints for video calls
export const DEFAULT_VIDEO_CONSTRAINTS: MediaTrackConstraints = {
  width: { ideal: 1280 },
  height: { ideal: 720 },
  facingMode: 'user',
};

export const DEFAULT_AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

export const DEFAULT_MEDIA_CONSTRAINTS: MediaConstraints = {
  video: DEFAULT_VIDEO_CONSTRAINTS,
  audio: DEFAULT_AUDIO_CONSTRAINTS,
};

// Audio-only constraints
export const AUDIO_ONLY_CONSTRAINTS: MediaConstraints = {
  video: false,
  audio: DEFAULT_AUDIO_CONSTRAINTS,
};
