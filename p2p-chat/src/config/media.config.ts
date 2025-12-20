// Media configuration

export interface MediaConfig {
  video: MediaTrackConstraints | boolean;
  audio: MediaTrackConstraints | boolean;
}

export const defaultMediaConfig: MediaConfig = {
  audio: true,
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    facingMode: 'user',
  },
};

export function getMediaConstraints(
  config: Partial<MediaConfig> = {}
): MediaStreamConstraints {
  const merged = { ...defaultMediaConfig, ...config };
  return {
    audio: merged.audio,
    video: merged.video,
  };
}
