import { useEffect, useCallback } from 'react';
import { useAtom, useSetAtom } from 'jotai';
import Peer from 'peerjs';
import {
  peerInstanceAtom,
  localPeerIdAtom,
  peerStateAtom,
  dataConnectionAtom,
  mediaConnectionAtom,
  connectionStateAtom,
  remotePeerIdAtom,
} from '@/atoms';
import { getFullPeerConfig } from '@/config';
import { loggers } from '@/utils';

const log = loggers.peer;

export function usePeerJS() {
  const [peerInstance, setPeerInstance] = useAtom(peerInstanceAtom);
  const [localPeerId, setLocalPeerId] = useAtom(localPeerIdAtom);
  const [peerState, setPeerState] = useAtom(peerStateAtom);
  const setDataConnection = useSetAtom(dataConnectionAtom);
  const setMediaConnection = useSetAtom(mediaConnectionAtom);
  const setConnectionState = useSetAtom(connectionStateAtom);
  const setRemotePeerId = useSetAtom(remotePeerIdAtom);

  // Initialize peer with optional custom ID
  const initializePeer = useCallback(
    (customId?: string) => {
      if (peerInstance) {
        log.warn('Peer already exists, destroying first');
        peerInstance.destroy();
      }

      setPeerState('connecting');
      const config = getFullPeerConfig();

      const peer = customId
        ? new Peer(customId, config)
        : new Peer(config);

      peer.on('open', (id) => {
        log.info('Peer opened with ID:', id);
        setLocalPeerId(id);
        setPeerState('open');
      });

      peer.on('connection', (conn) => {
        log.info('Incoming data connection from:', conn.peer);
        setDataConnection(conn);
        setRemotePeerId(conn.peer);
        setConnectionState('connecting');

        conn.on('open', () => {
          log.info('Data connection opened');
          setConnectionState('connected');
        });

        conn.on('close', () => {
          log.info('Data connection closed');
          setDataConnection(null);
          setConnectionState('disconnected');
        });

        conn.on('error', (err) => {
          log.error('Data connection error:', err);
          setConnectionState('error');
        });
      });

      peer.on('call', (call) => {
        log.info('Incoming media call from:', call.peer);
        setMediaConnection(call);
      });

      peer.on('close', () => {
        log.info('Peer closed');
        setPeerState('closed');
        setConnectionState('disconnected');
      });

      peer.on('disconnected', () => {
        log.warn('Peer disconnected from server');
        setPeerState('closed');
      });

      peer.on('error', (err) => {
        log.error('Peer error:', err);
        setPeerState('error');
      });

      setPeerInstance(peer);
      return peer;
    },
    [
      peerInstance,
      setPeerInstance,
      setLocalPeerId,
      setPeerState,
      setDataConnection,
      setMediaConnection,
      setConnectionState,
      setRemotePeerId,
    ]
  );

  // Destroy peer
  const destroyPeer = useCallback(() => {
    if (peerInstance) {
      log.info('Destroying peer');
      peerInstance.destroy();
      setPeerInstance(null);
      setLocalPeerId('');
      setPeerState('idle');
      setDataConnection(null);
      setMediaConnection(null);
      setConnectionState('disconnected');
      setRemotePeerId(null);
    }
  }, [
    peerInstance,
    setPeerInstance,
    setLocalPeerId,
    setPeerState,
    setDataConnection,
    setMediaConnection,
    setConnectionState,
    setRemotePeerId,
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (peerInstance) {
        peerInstance.destroy();
      }
    };
  }, [peerInstance]);

  return {
    peer: peerInstance,
    localPeerId,
    peerState,
    initializePeer,
    destroyPeer,
    isOpen: peerState === 'open',
  };
}
