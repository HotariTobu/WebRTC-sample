import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '@/types/signaling';
import { defaultDataChannelConfig, type DataChannelConfig } from '@/config/dataChannel.config';
import { loggers } from '@/utils/logger';

const log = loggers.dataChannel;

interface UseDataChannelOptions {
  pc: RTCPeerConnection | null;
  config?: Partial<DataChannelConfig>;
}

interface UseDataChannelReturn {
  channel: RTCDataChannel | null;
  channelState: RTCDataChannelState | 'none';
  messages: ChatMessage[];
  sendMessage: (content: string) => void;
  createChannel: (peerConnection?: RTCPeerConnection) => RTCDataChannel | null;
  setChannel: (channel: RTCDataChannel) => void;
  clearMessages: () => void;
}

function generateMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export function useDataChannel({
  pc,
  config,
}: UseDataChannelOptions): UseDataChannelReturn {
  const channelConfig = { ...defaultDataChannelConfig, ...config };
  const channelRef = useRef<RTCDataChannel | null>(null);
  const [channel, setChannelValue] = useState<RTCDataChannel | null>(null);
  const [channelState, setChannelState] = useState<RTCDataChannelState | 'none'>('none');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messageQueueRef = useRef<string[]>([]);

  // Set up channel event handlers
  const setupChannelHandlers = useCallback((channel: RTCDataChannel) => {
    channel.onopen = () => {
      log.info('Data channel opened');
      setChannelState('open');

      // Send queued messages
      while (messageQueueRef.current.length > 0) {
        const msg = messageQueueRef.current.shift();
        if (msg) {
          channel.send(msg);
        }
      }
    };

    channel.onclose = () => {
      log.info('Data channel closed');
      setChannelState('closed');
    };

    channel.onerror = (event) => {
      // Ignore errors from intentional close (hang-up)
      const rtcError = (event as RTCErrorEvent).error;
      if (rtcError?.message?.includes('Close called')) {
        log.debug('Data channel closed by user');
        return;
      }
      log.error('Data channel error', event);
    };

    channel.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const message: ChatMessage = {
          id: data.id || generateMessageId(),
          sender: 'remote',
          content: data.content,
          timestamp: data.timestamp || Date.now(),
        };
        setMessages((prev) => [...prev, message]);
      } catch {
        // Plain text message
        const message: ChatMessage = {
          id: generateMessageId(),
          sender: 'remote',
          content: event.data,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, message]);
      }
    };

    setChannelState(channel.readyState);
  }, []);

  // Create a new data channel
  const createChannel = useCallback((peerConnection?: RTCPeerConnection) => {
    const connection = peerConnection || pc;
    if (!connection) return null;

    const newChannel = connection.createDataChannel(
      channelConfig.label,
      channelConfig.options
    );

    channelRef.current = newChannel;
    setChannelValue(newChannel);
    setupChannelHandlers(newChannel);

    return newChannel;
  }, [pc, channelConfig.label, channelConfig.options, setupChannelHandlers]);

  // Set an existing channel (received from remote)
  const setChannel = useCallback(
    (newChannel: RTCDataChannel) => {
      channelRef.current = newChannel;
      setChannelValue(newChannel);
      setupChannelHandlers(newChannel);
    },
    [setupChannelHandlers]
  );

  // Send a message
  const sendMessage = useCallback((content: string) => {
    const message: ChatMessage = {
      id: generateMessageId(),
      sender: 'local',
      content,
      timestamp: Date.now(),
    };

    const messageData = JSON.stringify({
      id: message.id,
      content: message.content,
      timestamp: message.timestamp,
    });

    if (channelRef.current?.readyState === 'open') {
      channelRef.current.send(messageData);
      setMessages((prev) => [...prev, message]);
    } else {
      // Queue message if channel is not open yet
      messageQueueRef.current.push(messageData);
      setMessages((prev) => [...prev, message]);
    }
  }, []);

  // Clear all messages
  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (channelRef.current) {
        channelRef.current.close();
        channelRef.current = null;
      }
    };
  }, []);

  return {
    channel,
    channelState,
    messages,
    sendMessage,
    createChannel,
    setChannel,
    clearMessages,
  };
}
