import {
  createContext,
  useContext,
  type ReactNode,
} from 'react';
import { useDataChannel } from '@/hooks/useDataChannel';
import type { ChatMessage } from '@/types/signaling';

interface ChatContextValue {
  messages: ChatMessage[];
  sendMessage: (content: string) => void;
  clearMessages: () => void;
  createChannel: (pc?: RTCPeerConnection) => RTCDataChannel | null;
  setChannel: (channel: RTCDataChannel) => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

interface ChatProviderProps {
  children: ReactNode;
  pc: RTCPeerConnection | null;
}

export function ChatProvider({ children, pc }: ChatProviderProps) {
  const dataChannel = useDataChannel({ pc });

  const value: ChatContextValue = {
    messages: dataChannel.messages,
    sendMessage: dataChannel.sendMessage,
    clearMessages: dataChannel.clearMessages,
    createChannel: dataChannel.createChannel,
    setChannel: dataChannel.setChannel,
  };

  return (
    <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useChatContext() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChatContext must be used within a ChatProvider');
  }
  return context;
}
