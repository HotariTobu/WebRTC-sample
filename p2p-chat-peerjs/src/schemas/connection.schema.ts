import { z } from 'zod';

// Peer ID validation schema
export const peerIdSchema = z
  .string()
  .min(1, 'Peer ID is required')
  .max(64, 'Peer ID must be 64 characters or less')
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    'Peer ID can only contain letters, numbers, hyphens, and underscores'
  );

// Connection form schema
export const connectFormSchema = z.object({
  remotePeerId: peerIdSchema,
});

export type ConnectFormData = z.infer<typeof connectFormSchema>;
