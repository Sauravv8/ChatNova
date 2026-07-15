import * as groupRepo from '../repositories/groupRepository.js';
import { AuthError } from './authService.js';
import type { CreateGroupInput, UpdateGroupInput } from '@chatsphere/shared';
import type { GroupInfo, GroupMember } from '../repositories/groupRepository.js';
import type { MemberRole } from '@prisma/client';

// ─── Permission Helpers ──────────────────────────────────────────────────────

async function requireRole(
  groupId: string,
  userId: string,
  allowed: MemberRole[],
): Promise<MemberRole> {
  const role = await groupRepo.getMemberRole(groupId, userId);
  if (!role) throw new AuthError('NOT_A_MEMBER', 'You are not a member of this group', 403);
  if (!allowed.includes(role)) throw new AuthError('INSUFFICIENT_PERMISSIONS', 'You do not have permission', 403);
  return role;
}

// ─── Service Functions ───────────────────────────────────────────────────────

export async function createGroup(
  userId: string,
  input: CreateGroupInput,
): Promise<{ id: string }> {
  return groupRepo.createGroup(userId, input.name, input.description, input.memberIds);
}

export async function updateGroup(
  userId: string,
  input: UpdateGroupInput,
): Promise<void> {
  await requireRole(input.groupId, userId, ['OWNER', 'ADMIN']);
  await groupRepo.updateGroup(input.groupId, {
    name: input.name,
    description: input.description,
  });
}

export async function addMember(
  userId: string,
  groupId: string,
  targetUserId: string,
  role: MemberRole = 'MEMBER',
): Promise<void> {
  await requireRole(groupId, userId, ['OWNER', 'ADMIN']);

  // Check if target is already a member
  const existingRole = await groupRepo.getMemberRole(groupId, targetUserId);
  if (existingRole) throw new AuthError('ALREADY_MEMBER', 'User is already a member', 409);

  await groupRepo.addMember(groupId, targetUserId, role);
}

export async function removeMember(
  userId: string,
  groupId: string,
  targetUserId: string,
): Promise<void> {
  const callerRole = await requireRole(groupId, userId, ['OWNER', 'ADMIN']);

  // OWNER can remove anyone; ADMIN can only remove MEMBER
  if (callerRole === 'ADMIN') {
    const targetRole = await groupRepo.getMemberRole(groupId, targetUserId);
    if (targetRole === 'OWNER' || targetRole === 'ADMIN') {
      throw new AuthError('CANNOT_REMOVE', 'Admins cannot remove other admins or the owner', 403);
    }
  }

  // Cannot remove the owner
  if (userId === targetUserId) {
    const ownRole = await groupRepo.getMemberRole(groupId, userId);
    if (ownRole === 'OWNER') throw new AuthError('OWNER_CANNOT_LEAVE', 'Transfer ownership before leaving', 403);
  }

  await groupRepo.removeMember(groupId, targetUserId);
}

export async function getGroupInfo(
  userId: string,
  groupId: string,
): Promise<GroupInfo> {
  // Must be a member to view
  await requireRole(groupId, userId, ['OWNER', 'ADMIN', 'MEMBER']);
  const info = await groupRepo.getGroupInfo(groupId);
  if (!info) throw new AuthError('GROUP_NOT_FOUND', 'Group not found', 404);
  return info;
}

export async function getGroupMembers(
  userId: string,
  groupId: string,
): Promise<GroupMember[]> {
  await requireRole(groupId, userId, ['OWNER', 'ADMIN', 'MEMBER']);
  return groupRepo.getMembers(groupId);
}
