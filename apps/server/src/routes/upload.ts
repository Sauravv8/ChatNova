import { Router, type IRouter } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { uploadSingle, handleUploadErrors } from '../middlewares/upload.js';
import { uploadAttachment } from '../controllers/uploadController.js';

const router: IRouter = Router();

router.use(requireAuth);
router.post('/', uploadSingle, handleUploadErrors, uploadAttachment);

export default router;
