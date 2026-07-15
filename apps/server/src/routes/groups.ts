import { Router, type IRouter } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import * as groupCtrl from '../controllers/groupController.js';

const router: IRouter = Router();

// All group routes require authentication
router.use(requireAuth);

router.post('/', groupCtrl.createGroup);
router.patch('/:groupId', groupCtrl.updateGroup);
router.get('/:groupId', groupCtrl.getGroupInfo);
router.get('/:groupId/members', groupCtrl.getGroupMembers);
router.post('/:groupId/members', groupCtrl.addMember);
router.delete('/:groupId/members/:userId', groupCtrl.removeMember);

export default router;
