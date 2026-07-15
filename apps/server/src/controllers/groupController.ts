import type { Request, Response, NextFunction } from 'express';
import * as groupService from '../services/groupService.js';
import {
  CreateGroupSchema,
  UpdateGroupSchema,
  AddMemberSchema,
  RemoveMemberSchema,
} from '@chatsphere/shared';

// ─── Create Group ─────────────────────────────────────────────────────────────

export async function createGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = CreateGroupSchema.parse(req.body);
    const result = await groupService.createGroup(req.user!.userId, input);
    res.status(201).json({ success: true, data: result });
  } catch (err) { next(err); }
}

// ─── Update Group ─────────────────────────────────────────────────────────────

export async function updateGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const groupId = String(req.params['groupId'] ?? '');
    const body = UpdateGroupSchema.parse({ ...req.body, groupId });
    await groupService.updateGroup(req.user!.userId, body);
    res.json({ success: true, message: 'Group updated' });
  } catch (err) { next(err); }
}

// ─── Get Group Info ───────────────────────────────────────────────────────────

export async function getGroupInfo(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const groupId = String(req.params['groupId'] ?? '');
    const info = await groupService.getGroupInfo(req.user!.userId, groupId);
    res.json({ success: true, data: info });
  } catch (err) { next(err); }
}

// ─── Get Group Members ────────────────────────────────────────────────────────

export async function getGroupMembers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const groupId = String(req.params['groupId'] ?? '');
    const members = await groupService.getGroupMembers(req.user!.userId, groupId);
    res.json({ success: true, data: members });
  } catch (err) { next(err); }
}

// ─── Add Member ───────────────────────────────────────────────────────────────

export async function addMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const groupId = String(req.params['groupId'] ?? '');
    const input = AddMemberSchema.parse({ ...req.body, groupId });
    await groupService.addMember(req.user!.userId, groupId, input.userId, input.role);
    res.status(201).json({ success: true, message: 'Member added' });
  } catch (err) { next(err); }
}

// ─── Remove Member ────────────────────────────────────────────────────────────

export async function removeMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const groupId = String(req.params['groupId'] ?? '');
    const targetUserId = String(req.params['userId'] ?? '');
    RemoveMemberSchema.parse({ groupId, userId: targetUserId });
    await groupService.removeMember(req.user!.userId, groupId, targetUserId);
    res.json({ success: true, message: 'Member removed' });
  } catch (err) { next(err); }
}
