import type { Request, Response } from 'express';
import * as conversationService from '../services/conversationService.js';
import { AuthError } from '../services/authService.js';
import { CreateConversationSchema } from '@chatsphere/shared';

function handleError(res: Response, err: unknown): void {
  if (err instanceof AuthError) {
    res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } });
    return;
  }
  throw err;
}

// GET /api/conversations
export async function listConversations(req: Request, res: Response): Promise<void> {
  try {
    const { userId } = req.user!;
    const data = await conversationService.getUserConversations(userId);
    res.json({ success: true, data });
  } catch (err) { handleError(res, err); }
}

// POST /api/conversations
export async function createConversation(req: Request, res: Response): Promise<void> {
  try {
    const { userId } = req.user!;
    const input = CreateConversationSchema.parse(req.body);
    const result = await conversationService.createDirect(userId, input);
    res.status(result.isNew ? 201 : 200).json({ success: true, data: result });
  } catch (err) { handleError(res, err); }
}

// GET /api/conversations/:id
export async function getConversation(req: Request, res: Response): Promise<void> {
  try {
    const { userId } = req.user!;
    const params = req.params as Record<string, string>;
    const data = await conversationService.getConversationById(params['id'] ?? '', userId);
    res.json({ success: true, data });
  } catch (err) { handleError(res, err); }
}
