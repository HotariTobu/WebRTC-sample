// ICE utilities

import { defaultWebRTCConfig } from '@/config';

/**
 * Wait for ICE gathering to complete with a timeout.
 * Resolves when gathering is complete or timeout is reached.
 */
export function waitForIceGathering(
  pc: RTCPeerConnection,
  timeout: number = defaultWebRTCConfig.iceGatheringTimeout
): Promise<void> {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') {
      console.log('[iceUtils] ICE gathering already complete');
      resolve();
      return;
    }

    const timeoutId = setTimeout(() => {
      console.log('[iceUtils] ICE gathering timeout after', timeout, 'ms');
      pc.removeEventListener('icegatheringstatechange', checkState);
      resolve();
    }, timeout);

    const checkState = () => {
      if (pc.iceGatheringState === 'complete') {
        console.log('[iceUtils] ICE gathering complete');
        clearTimeout(timeoutId);
        pc.removeEventListener('icegatheringstatechange', checkState);
        resolve();
      }
    };

    pc.addEventListener('icegatheringstatechange', checkState);
  });
}

/**
 * Check if ICE gathering is complete.
 */
export function isIceGatheringComplete(pc: RTCPeerConnection): boolean {
  return pc.iceGatheringState === 'complete';
}
