import { z } from 'zod';

// IDs are Prisma CUIDs — use string validation, not uuid()
const cuid = () => z.string().min(1);

export const SendMessageSchema = z.object({
  conversationId: cuid(),
  content: z.string().min(1).max(4000, 'Message too long').optional(),
  replyToId: cuid().optional(),
  type: z.enum(['TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'FILE', 'GIF']).default('TEXT'),
  attachmentUrl: z.string().url().optional(),
  attachmentMeta: z
    .object({
      filename: z.string(),
      size: z.number().max(26_214_400, 'File exceeds 25MB limit'),
      mimeType: z.string(),
      width: z.number().optional(),
      height: z.number().optional(),
      duration: z.number().optional(),
    })
    .optional(),
});

export const EditMessageSchema = z.object({
  messageId: cuid(),
  content: z.string().min(1).max(4000),
});

export const DeleteMessageSchema = z.object({
  messageId: cuid(),
});

export const MarkReadSchema = z.object({
  conversationId: cuid(),
  messageId: cuid(),
});

export const MessageCursorSchema = z.object({
  conversationId: cuid(),
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(50).default(30),
});

export const AddReactionSchema = z.object({
  messageId: cuid(),
  emoji: z.string().max(8),
});

export type SendMessageInput = z.infer<typeof SendMessageSchema>;
export type EditMessageInput = z.infer<typeof EditMessageSchema>;
export type MessageCursorInput = z.infer<typeof MessageCursorSchema>;
export type AddReactionInput = z.infer<typeof AddReactionSchema>;
