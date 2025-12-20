import { z } from 'zod';

// Chat message validation schema
export const chatMessageSchema = z.object({
  id: z.string(),
  senderId: z.string(),
  content: z.string().min(1),
  timestamp: z.number(),
  isLocal: z.boolean(),
});

// Message input form schema
export const messageInputSchema = z.object({
  content: z.string().min(1, 'Message cannot be empty').max(1000, 'Message is too long'),
});

export type MessageInputFormData = z.infer<typeof messageInputSchema>;
