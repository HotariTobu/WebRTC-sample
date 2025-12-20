import { useCallback, useState } from 'react';
import { waitForIceGathering as waitForIce } from '@/utils';
import { defaultWebRTCConfig } from '@/config';

interface UseIceGatheringOptions {
  timeout?: number;
}

interface UseIceGatheringReturn {
  isGathering: boolean;
  waitForIceGathering: (pc: RTCPeerConnection) => Promise<void>;
}

export function useIceGathering(
  options: UseIceGatheringOptions = {}
): UseIceGatheringReturn {
  const { timeout = defaultWebRTCConfig.iceGatheringTimeout } = options;
  const [isGathering, setIsGathering] = useState(false);

  const waitForIceGathering = useCallback(
    async (pc: RTCPeerConnection): Promise<void> => {
      setIsGathering(true);
      try {
        await waitForIce(pc, timeout);
      } finally {
        setIsGathering(false);
      }
    },
    [timeout]
  );

  return {
    isGathering,
    waitForIceGathering,
  };
}
