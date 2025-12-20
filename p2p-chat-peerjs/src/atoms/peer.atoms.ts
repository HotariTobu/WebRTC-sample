import { atom } from 'jotai';
import type Peer from 'peerjs';
import type { DataConnection, MediaConnection } from 'peerjs';

// PeerJS Peer instance
export const peerInstanceAtom = atom<Peer | null>(null);

// Active data connection for chat
export const dataConnectionAtom = atom<DataConnection | null>(null);

// Active media connection for video/audio
export const mediaConnectionAtom = atom<MediaConnection | null>(null);

// Derived atom: has active data connection
export const hasDataConnectionAtom = atom((get) => {
  const conn = get(dataConnectionAtom);
  return conn !== null && conn.open;
});

// Derived atom: has active media connection
export const hasMediaConnectionAtom = atom((get) => {
  const conn = get(mediaConnectionAtom);
  return conn !== null && conn.open;
});
