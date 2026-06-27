import { Router } from 'express';
import type { Router as ExpressRouter } from 'express';
import * as conversationController from '../controllers/conversationController.js';
import { requireAuth } from '../middlewares/auth.js';

const router: ExpressRouter = Router();

router.get('/', requireAuth, conversationController.listConversations);
router.post('/', requireAuth, conversationController.createConversation);
router.get('/:id', requireAuth, conversationController.getConversation);

export default router;
