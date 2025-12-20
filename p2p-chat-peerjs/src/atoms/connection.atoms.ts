import { atom } from 'jotai';
import type { ConnectionState, PeerState } from '@/types';

// Local peer ID
export const localPeerIdAtom = atom<string>('');

// Remote peer ID
export const remotePeerIdAtom = atom<string | null>(null);

// Connection state
export const connectionStateAtom = atom<ConnectionState>('disconnected');

// Peer state (PeerJS Peer instance state)
export const peerStateAtom = atom<PeerState>('idle');

// Derived atom: is connected
export const isConnectedAtom = atom((get) => {
  return get(connectionStateAtom) === 'connected';
});

// Derived atom: connection info
export const connectionInfoAtom = atom((get) => ({
  localPeerId: get(localPeerIdAtom),
  remotePeerId: get(remotePeerIdAtom),
  connectionState: get(connectionStateAtom),
  peerState: get(peerStateAtom),
}));
