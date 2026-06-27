import { Router } from 'express';
import type { Router as ExpressRouter } from 'express';
import * as messageController from '../controllers/messageController.js';
import { requireAuth } from '../middlewares/auth.js';

const router: ExpressRouter = Router();

// GET /api/messages?conversationId=&cursor=&limit=
router.get('/', requireAuth, messageController.getMessages);

export default router;
