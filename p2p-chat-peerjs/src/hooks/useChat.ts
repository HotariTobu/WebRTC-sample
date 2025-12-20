import { useAtomValue, useSetAtom } from 'jotai';
import {
  messagesAtom,
  clearMessagesAtom,
  messageCountAtom,
  hasMessagesAtom,
} from '@/atoms';
import { useDataConnection } from './useDataConnection';
import { loggers } from '@/utils';

const log = loggers.chat;

export function useChat() {
  const messages = useAtomValue(messagesAtom);
  const messageCount = useAtomValue(messageCountAtom);
  const hasMessages = useAtomValue(hasMessagesAtom);
  const clearMessages = useSetAtom(clearMessagesAtom);
  const { sendMessage: sendDataMessage, isConnected } = useDataConnection();

  // Send a chat message
  const sendMessage = (content: string): boolean => {
    if (!content.trim()) {
      log.warn('Cannot send empty message');
      return false;
    }

    if (!isConnected) {
      log.warn('Cannot send message: not connected');
      return false;
    }

    return sendDataMessage(content);
  };

  // Clear all messages
  const clearChat = () => {
    log.info('Clearing chat messages');
    clearMessages();
  };

  return {
    messages,
    messageCount,
    hasMessages,
    isConnected,
    sendMessage,
    clearChat,
  };
}
