import { z } from 'zod';

export const SendMessageSchema = z.object({
  conversationId: z.string().uuid('Invalid conversation ID'),
  content: z.string().min(1).max(4000, 'Message too long').optional(),
  replyToId: z.string().uuid().optional(),
  type: z.enum(['TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'FILE', 'GIF']).default('TEXT'),
  attachmentUrl: z.string().url().optional(),
  attachmentMeta: z
    .object({
      filename: z.string(),
      size: z.number().max(26_214_400, 'File exceeds 25MB limit'), // 25MB
      mimeType: z.string(),
      width: z.number().optional(),
      height: z.number().optional(),
      duration: z.number().optional(),
    })
    .optional(),
});

export const EditMessageSchema = z.object({
  messageId: z.string().uuid(),
  content: z.string().min(1).max(4000),
});

export const DeleteMessageSchema = z.object({
  messageId: z.string().uuid(),
});

export const MarkReadSchema = z.object({
  conversationId: z.string().uuid(),
  messageId: z.string().uuid(),
});

export const MessageCursorSchema = z.object({
  conversationId: z.string().uuid(),
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().min(1).max(50).default(30),
});

export const AddReactionSchema = z.object({
  messageId: z.string().uuid(),
  emoji: z.string().emoji().max(2),
});

export type SendMessageInput = z.infer<typeof SendMessageSchema>;
export type EditMessageInput = z.infer<typeof EditMessageSchema>;
export type MessageCursorInput = z.infer<typeof MessageCursorSchema>;
export type AddReactionInput = z.infer<typeof AddReactionSchema>;
