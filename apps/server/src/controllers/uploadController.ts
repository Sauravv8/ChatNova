import type { Request, Response, NextFunction } from 'express';
import * as uploadService from '../services/uploadService.js';
import * as messageRepo from '../repositories/messageRepository.js';
import * as convRepo from '../repositories/conversationRepository.js';
import { AuthError } from '../services/authService.js';

export async function uploadAttachment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const file = req.file;
    if (!file) { res.status(400).json({ success: false, error: 'No file provided' }); return; }

    const { conversationId } = req.body as { conversationId?: string };
    if (!conversationId) { res.status(400).json({ success: false, error: 'conversationId is required' }); return; }

    const userId = req.user!.userId;

    // Verify membership
    const isMember = await convRepo.isMember(conversationId, userId);
    if (!isMember) throw new AuthError('NOT_MEMBER', 'Not a member of this conversation', 403);

    // Determine message type from MIME
    let type: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE' = 'FILE';
    if (file.mimetype.startsWith('image/')) type = 'IMAGE';
    else if (file.mimetype.startsWith('video/')) type = 'VIDEO';
    else if (file.mimetype.startsWith('audio/')) type = 'AUDIO';

    // Create the message first (content is the filename)
    const msg = await messageRepo.createMessage({
      conversationId,
      senderId: userId,
      content: file.originalname,
      type,
    });

    await convRepo.updateLastMessage(conversationId, msg.id);

    // Upload file and create attachment
    const attachment = await uploadService.uploadFile(
      msg.id,
      file.buffer,
      file.mimetype,
      file.originalname,
      file.size,
    );

    res.status(201).json({
      success: true,
      data: {
        message: msg,
        attachment,
      },
    });
  } catch (err) {
    next(err);
  }
}
