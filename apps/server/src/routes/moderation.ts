import { Router, type IRouter } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import * as moderationCtrl from '../controllers/moderationController.js';

const router: IRouter = Router();

router.use(requireAuth);

// Block / Unblock
router.post('/users/:userId/block', moderationCtrl.blockUser);
router.delete('/users/:userId/block', moderationCtrl.unblockUser);
router.get('/users/:userId/blocked', moderationCtrl.isBlocked);
router.get('/users/blocked', moderationCtrl.getBlockedUsers);

// Reports
router.post('/reports', moderationCtrl.reportUser);

export default router;
