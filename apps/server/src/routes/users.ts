import { Router } from 'express';
import type { Router as ExpressRouter } from 'express';
import multer from 'multer';
import * as userController from '../controllers/userController.js';
import { validate } from '../middlewares/validate.js';
import { requireAuth } from '../middlewares/auth.js';
import { uploadRateLimit } from '../middlewares/rateLimit.js';
import { UpdateProfileSchema, ChangePasswordSchema } from '@chatsphere/shared';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from '../lib/cloudinary.js';

const router: ExpressRouter = Router();

// ── Multer (memory storage — buffers go to Cloudinary, never disk) ────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} is not allowed`));
    }
  },
});

// ── User Routes ───────────────────────────────────────────────────────────────

// GET /api/users/me
router.get('/me', requireAuth, userController.getMe);

// PATCH /api/users/me
router.patch(
  '/me',
  requireAuth,
  validate(UpdateProfileSchema),
  userController.updateMe,
);

// PATCH /api/users/me/password
router.patch(
  '/me/password',
  requireAuth,
  validate(ChangePasswordSchema),
  userController.changePassword,
);

// POST /api/users/me/avatar
router.post(
  '/me/avatar',
  requireAuth,
  uploadRateLimit,
  upload.single('avatar'),
  userController.uploadAvatar,
);

// GET /api/users/search — must come before /:userId wildcard
router.get('/search', requireAuth, userController.searchUsers);

// GET /api/users/:userId — public profile
router.get('/:userId', requireAuth, userController.getUserById);

export default router;
