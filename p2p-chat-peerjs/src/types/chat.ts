// Chat-related types

export interface ChatMessage {
  id: string;
  senderId: string;
  content: string;
  timestamp: number;
  isLocal: boolean;
}

export type MessageInput = Omit<ChatMessage, 'id' | 'timestamp'>;
