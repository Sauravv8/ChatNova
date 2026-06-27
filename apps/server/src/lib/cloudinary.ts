import { v2 as cloudinary } from 'cloudinary';
import { logger } from './logger.js';

cloudinary.config({
  cloud_name: process.env['CLOUD_NAME'],
  api_key: process.env['API_KEY'],
  api_secret: process.env['API_SECRET'],
  secure: true,
});

export { cloudinary };

// ─── Allowed MIME types ──────────────────────────────────────────────────────
export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
  'audio/webm',
  'application/pdf',
]);

export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

// ─── Upload helper ───────────────────────────────────────────────────────────
export async function uploadToCloudinary(
  fileBuffer: Buffer,
  options: { folder: string; publicId?: string; resourceType?: 'image' | 'video' | 'raw' | 'auto' },
): Promise<{ url: string; publicId: string; width?: number; height?: number; duration?: number }> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder,
        public_id: options.publicId,
        resource_type: options.resourceType ?? 'auto',
        overwrite: false,
      },
      (error, result) => {
        if (error || !result) {
          logger.error('Cloudinary upload failed', { error });
          reject(error ?? new Error('Cloudinary upload failed'));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          duration: result.duration,
        });
      },
    );
    uploadStream.end(fileBuffer);
  });
}

export async function deleteFromCloudinary(publicId: string): Promise<void> {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    logger.error('Cloudinary delete failed', { publicId, error: err });
  }
}
