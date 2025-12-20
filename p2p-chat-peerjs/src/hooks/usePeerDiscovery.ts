import { useState, useCallback, useEffect } from 'react';
import { useAtomValue } from 'jotai';
import { localPeerIdAtom, peerStateAtom } from '@/atoms';
import { loggers } from '@/utils';

const log = loggers.peer;

export function usePeerDiscovery() {
  const [peers, setPeers] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const localPeerId = useAtomValue(localPeerIdAtom);
  const peerState = useAtomValue(peerStateAtom);

  const fetchPeers = useCallback(async () => {
    if (peerState !== 'open') return;

    setIsLoading(true);
    try {
      // PeerServer discovery API - uses same origin via Vite proxy
      const response = await fetch('/peerjs/peerjs/peers');
      if (response.ok) {
        const allPeers: string[] = await response.json();
        // Filter out self
        const otherPeers = allPeers.filter((id) => id !== localPeerId);
        setPeers(otherPeers);
        log.debug('Discovered peers:', otherPeers);
      }
    } catch (err) {
      log.error('Failed to fetch peers:', err);
    } finally {
      setIsLoading(false);
    }
  }, [localPeerId, peerState]);

  // Auto-refresh peer list when connected
  useEffect(() => {
    if (peerState !== 'open') {
      setPeers([]);
      return;
    }

    // Initial fetch
    fetchPeers();

    // Refresh every 3 seconds
    const interval = setInterval(fetchPeers, 3000);
    return () => clearInterval(interval);
  }, [peerState, fetchPeers]);

  return {
    peers,
    isLoading,
    refreshPeers: fetchPeers,
    hasPeers: peers.length > 0,
  };
}
