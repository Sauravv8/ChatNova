import { prisma } from '../lib/prisma.js';
import type { MemberRole } from '@prisma/client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GroupMember {
  id: string;
  userId: string;
  role: MemberRole;
  joinedAt: Date;
  user: {
    id: string;
    displayName: string;
    username: string;
    status: string;
    profile: { avatarUrl: string | null } | null;
  };
}

export interface GroupInfo {
  id: string;
  name: string | null;
  description: string | null;
  avatarUrl: string | null;
  createdBy: string | null;
  createdAt: Date;
  memberCount: number;
}

// ─── Queries ─────────────────────────────────────────────────────────────────

export async function createGroup(
  creatorId: string,
  name: string,
  description: string | undefined,
  memberIds: string[],
): Promise<{ id: string }> {
  // Include creator + all memberIds, deduplicated
  const allMembers = [...new Set([creatorId, ...memberIds])];

  const conv = await prisma.conversation.create({
    data: {
      type: 'GROUP',
      name,
      description: description ?? null,
      createdBy: creatorId,
      members: {
        create: allMembers.map((uid) => ({
          userId: uid,
          role: uid === creatorId ? 'OWNER' : 'MEMBER',
        })),
      },
    },
    select: { id: true },
  });

  return { id: conv.id };
}

export async function updateGroup(
  groupId: string,
  patch: { name?: string; description?: string; avatarUrl?: string },
): Promise<void> {
  await prisma.conversation.update({
    where: { id: groupId },
    data: {
      ...(patch.name !== undefined && { name: patch.name }),
      ...(patch.description !== undefined && { description: patch.description }),
      ...(patch.avatarUrl !== undefined && { avatarUrl: patch.avatarUrl }),
    },
  });
}

export async function addMember(
  groupId: string,
  userId: string,
  role: MemberRole = 'MEMBER',
): Promise<void> {
  await prisma.conversationMember.create({
    data: { conversationId: groupId, userId, role },
  });
}

export async function removeMember(groupId: string, userId: string): Promise<void> {
  await prisma.conversationMember.delete({
    where: { conversationId_userId: { conversationId: groupId, userId } },
  });
}

export async function getMembers(groupId: string): Promise<GroupMember[]> {
  return prisma.conversationMember.findMany({
    where: { conversationId: groupId },
    include: {
      user: {
        select: {
          id: true,
          displayName: true,
          username: true,
          status: true,
          profile: { select: { avatarUrl: true } },
        },
      },
    },
    orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
  });
}

export async function getMemberRole(
  groupId: string,
  userId: string,
): Promise<MemberRole | null> {
  const m = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId: groupId, userId } },
    select: { role: true },
  });
  return m?.role ?? null;
}

export async function getGroupInfo(groupId: string): Promise<GroupInfo | null> {
  const conv = await prisma.conversation.findUnique({
    where: { id: groupId },
    select: {
      id: true,
      name: true,
      description: true,
      avatarUrl: true,
      createdBy: true,
      createdAt: true,
      _count: { select: { members: true } },
    },
  });
  if (!conv || !conv.name) return null;
  return {
    id: conv.id,
    name: conv.name,
    description: conv.description,
    avatarUrl: conv.avatarUrl,
    createdBy: conv.createdBy,
    createdAt: conv.createdAt,
    memberCount: conv._count.members,
  };
}

export async function isGroupConversation(conversationId: string): Promise<boolean> {
  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { type: true },
  });
  return conv?.type === 'GROUP';
}
