import { atom } from 'jotai';

// Local media stream
export const localStreamAtom = atom<MediaStream | null>(null);

// Remote media stream
export const remoteStreamAtom = atom<MediaStream | null>(null);

// Video enabled state
export const isVideoEnabledAtom = atom<boolean>(true);

// Audio enabled state
export const isAudioEnabledAtom = atom<boolean>(true);

// Camera active state
export const isCameraActiveAtom = atom<boolean>(false);

// Derived atom: media state
export const mediaStateAtom = atom((get) => ({
  localStream: get(localStreamAtom),
  remoteStream: get(remoteStreamAtom),
  isVideoEnabled: get(isVideoEnabledAtom),
  isAudioEnabled: get(isAudioEnabledAtom),
  isCameraActive: get(isCameraActiveAtom),
}));
