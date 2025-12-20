import { type ReactNode } from 'react';
import { ConnectionProvider, useConnectionContext } from './ConnectionContext';

interface WebRTCProviderProps {
  children: ReactNode;
}

export function WebRTCProvider({ children }: WebRTCProviderProps) {
  return <ConnectionProvider>{children}</ConnectionProvider>;
}

// Backward-compatible unified hook
export function useWebRTCContext() {
  return useConnectionContext();
}
