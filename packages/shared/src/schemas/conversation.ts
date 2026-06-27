import { z } from 'zod';

export const CreateConversationSchema = z.object({
  participantId: z.string().uuid('Invalid participant ID'),
});

export const CreateGroupSchema = z.object({
  name: z.string().min(1, 'Group name required').max(100),
  description: z.string().max(500).optional(),
  memberIds: z.array(z.string().uuid()).min(1, 'At least one member required').max(256),
});

export const UpdateGroupSchema = z.object({
  groupId: z.string().uuid(),
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
});

export const AddMemberSchema = z.object({
  groupId: z.string().uuid(),
  userId: z.string().uuid(),
  role: z.enum(['MEMBER', 'ADMIN']).default('MEMBER'),
});

export const RemoveMemberSchema = z.object({
  groupId: z.string().uuid(),
  userId: z.string().uuid(),
});

export type CreateConversationInput = z.infer<typeof CreateConversationSchema>;
export type CreateGroupInput = z.infer<typeof CreateGroupSchema>;
export type UpdateGroupInput = z.infer<typeof UpdateGroupSchema>;
