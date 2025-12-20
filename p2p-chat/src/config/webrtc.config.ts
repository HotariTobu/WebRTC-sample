// WebRTC configuration

export interface WebRTCConfig {
  iceServers: RTCIceServer[];
  iceGatheringTimeout: number;
  bundlePolicy?: RTCBundlePolicy;
  iceCandidatePoolSize?: number;
}

export const defaultWebRTCConfig: WebRTCConfig = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
  iceGatheringTimeout: 5000,
};

export function getRTCConfiguration(
  config: Partial<WebRTCConfig> = {}
): RTCConfiguration {
  const merged = { ...defaultWebRTCConfig, ...config };
  return {
    iceServers: merged.iceServers,
    bundlePolicy: merged.bundlePolicy,
    iceCandidatePoolSize: merged.iceCandidatePoolSize,
  };
}
