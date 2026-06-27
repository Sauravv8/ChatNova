import type { Request, Response } from 'express';
import * as messageService from '../services/messageService.js';
import { AuthError } from '../services/authService.js';

function handleError(res: Response, err: unknown): void {
  if (err instanceof AuthError) {
    res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } });
    return;
  }
  throw err;
}

// GET /api/messages?conversationId=&cursor=&limit=
export async function getMessages(req: Request, res: Response): Promise<void> {
  try {
    const { userId } = req.user!;
    const { conversationId, cursor, limit } = req.query as {
      conversationId?: string;
      cursor?: string;
      limit?: string;
    };

    if (!conversationId) {
      res.status(400).json({ success: false, error: { code: 'MISSING_PARAM', message: 'conversationId is required' } });
      return;
    }

    const parsedLimit = Math.min(Math.max(parseInt(limit ?? '30', 10) || 30, 1), 50);
    const result = await messageService.getMessages(userId, conversationId, cursor, parsedLimit);

    res.json({
      success: true,
      data: result.messages.map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
        editedAt: m.editedAt?.toISOString() ?? null,
        deletedAt: m.deletedAt?.toISOString() ?? null,
        deliveredAt: m.deliveredAt?.toISOString() ?? null,
        readAt: m.readAt?.toISOString() ?? null,
      })),
      meta: { nextCursor: result.nextCursor, hasMore: result.nextCursor !== null },
    });
  } catch (err) { handleError(res, err); }
}
