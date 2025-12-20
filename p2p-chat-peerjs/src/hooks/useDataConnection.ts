import { useCallback } from 'react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import type { DataConnection } from 'peerjs';
import {
  peerInstanceAtom,
  dataConnectionAtom,
  connectionStateAtom,
  remotePeerIdAtom,
  addMessageAtom,
  localPeerIdAtom,
} from '@/atoms';
import type { ChatMessage } from '@/types';
import { loggers } from '@/utils';

const log = loggers.dataConnection;

interface DataPayload {
  type: 'message';
  data: ChatMessage;
}

export function useDataConnection() {
  const peer = useAtomValue(peerInstanceAtom);
  const localPeerId = useAtomValue(localPeerIdAtom);
  const [dataConnection, setDataConnection] = useAtom(dataConnectionAtom);
  const [connectionState, setConnectionState] = useAtom(connectionStateAtom);
  const [remotePeerId, setRemotePeerId] = useAtom(remotePeerIdAtom);
  const addMessage = useSetAtom(addMessageAtom);

  // Setup data connection event handlers
  const setupConnectionHandlers = useCallback(
    (conn: DataConnection) => {
      conn.on('open', () => {
        log.info('Data connection opened to:', conn.peer);
        setConnectionState('connected');
      });

      conn.on('data', (data) => {
        log.debug('Received data:', data);
        const payload = data as DataPayload;
        if (payload.type === 'message') {
          addMessage({
            ...payload.data,
            isLocal: false,
          });
        }
      });

      conn.on('close', () => {
        log.info('Data connection closed');
        setDataConnection(null);
        setConnectionState('disconnected');
        setRemotePeerId(null);
      });

      conn.on('error', (err) => {
        log.error('Data connection error:', err);
        setConnectionState('error');
      });
    },
    [setConnectionState, setDataConnection, setRemotePeerId, addMessage]
  );

  // Connect to a remote peer
  const connect = useCallback(
    (targetPeerId: string) => {
      if (!peer) {
        log.error('Peer not initialized');
        return null;
      }

      if (dataConnection) {
        log.warn('Already connected, closing existing connection');
        dataConnection.close();
      }

      log.info('Connecting to peer:', targetPeerId);
      setConnectionState('connecting');
      setRemotePeerId(targetPeerId);

      const conn = peer.connect(targetPeerId, {
        reliable: true,
      });

      setupConnectionHandlers(conn);
      setDataConnection(conn);

      return conn;
    },
    [
      peer,
      dataConnection,
      setConnectionState,
      setRemotePeerId,
      setDataConnection,
      setupConnectionHandlers,
    ]
  );

  // Disconnect from remote peer
  const disconnect = useCallback(() => {
    if (dataConnection) {
      log.info('Disconnecting from peer');
      dataConnection.close();
      setDataConnection(null);
      setConnectionState('disconnected');
      setRemotePeerId(null);
    }
  }, [dataConnection, setDataConnection, setConnectionState, setRemotePeerId]);

  // Send a message
  const sendMessage = useCallback(
    (content: string) => {
      if (!dataConnection || !dataConnection.open) {
        log.error('No open data connection');
        return false;
      }

      const message: ChatMessage = {
        id: crypto.randomUUID(),
        senderId: localPeerId,
        content,
        timestamp: Date.now(),
        isLocal: true,
      };

      const payload: DataPayload = {
        type: 'message',
        data: message,
      };

      dataConnection.send(payload);
      addMessage(message);
      log.debug('Sent message:', content);

      return true;
    },
    [dataConnection, localPeerId, addMessage]
  );

  return {
    dataConnection,
    connectionState,
    remotePeerId,
    isConnected: connectionState === 'connected',
    connect,
    disconnect,
    sendMessage,
    setupConnectionHandlers,
  };
}
