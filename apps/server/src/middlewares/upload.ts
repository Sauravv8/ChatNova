import multer from 'multer';
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from '../lib/cloudinary.js';

// ─── Multer config — memory storage for streaming to Cloudinary ──────────────

const storage = multer.memoryStorage();

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
): void => {
  if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not allowed`));
  }
};

export const uploadSingle: RequestHandler = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
}).single('file') as RequestHandler;

// ─── Error wrapper (multer errors → 400) ────────────────────────────────────

export function handleUploadErrors(
  err: Error,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ success: false, error: 'File exceeds 25MB limit' });
      return;
    }
    res.status(400).json({ success: false, error: err.message });
    return;
  }
  if (err?.message?.includes('not allowed')) {
    res.status(400).json({ success: false, error: err.message });
    return;
  }
  next(err);
}
