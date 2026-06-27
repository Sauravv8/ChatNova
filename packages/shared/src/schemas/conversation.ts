import { z } from 'zod';

const cuid = () => z.string().min(1);

export const CreateConversationSchema = z.object({
  participantId: cuid(),
});

export const CreateGroupSchema = z.object({
  name: z.string().min(1, 'Group name required').max(100),
  description: z.string().max(500).optional(),
  memberIds: z.array(cuid()).min(1, 'At least one member required').max(256),
});

export const UpdateGroupSchema = z.object({
  groupId: cuid(),
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
});

export const AddMemberSchema = z.object({
  groupId: cuid(),
  userId: cuid(),
  role: z.enum(['MEMBER', 'ADMIN']).default('MEMBER'),
});

export const RemoveMemberSchema = z.object({
  groupId: cuid(),
  userId: cuid(),
});

export type CreateConversationInput = z.infer<typeof CreateConversationSchema>;
export type CreateGroupInput = z.infer<typeof CreateGroupSchema>;
export type UpdateGroupInput = z.infer<typeof UpdateGroupSchema>;
