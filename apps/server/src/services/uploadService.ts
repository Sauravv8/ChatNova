import { uploadToCloudinary } from '../lib/cloudinary.js';
import { prisma } from '../lib/prisma.js';
import { logger } from '../lib/logger.js';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UploadResult {
  id: string;
  url: string;
  publicId: string;
  filename: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  duration: number | null;
}

// ─── Resource type detection ─────────────────────────────────────────────────

function getResourceType(mimeType: string): 'image' | 'video' | 'raw' {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/') || mimeType.startsWith('audio/')) return 'video';
  return 'raw';
}

// ─── Upload + persist ────────────────────────────────────────────────────────

export async function uploadFile(
  messageId: string,
  buffer: Buffer,
  mimeType: string,
  originalName: string,
  size: number,
): Promise<UploadResult> {
  const resourceType = getResourceType(mimeType);
  const folder = `chatsphere/${mimeType.split('/')[0]}`;

  logger.info('Uploading file to Cloudinary', { filename: originalName, mimeType, size, folder });

  const result = await uploadToCloudinary(buffer, { folder, resourceType });

  const attachment = await prisma.messageAttachment.create({
    data: {
      messageId,
      url: result.url,
      publicId: result.publicId,
      filename: originalName,
      mimeType,
      size,
      width: result.width ?? null,
      height: result.height ?? null,
      duration: result.duration ? Math.round(result.duration) : null,
    },
  });

  return {
    id: attachment.id,
    url: result.url,
    publicId: result.publicId,
    filename: originalName,
    mimeType,
    size,
    width: result.width ?? null,
    height: result.height ?? null,
    duration: result.duration ? Math.round(result.duration) : null,
  };
}

// ─── Get attachments for a message ───────────────────────────────────────────

export async function getAttachmentsForMessages(
  messageIds: string[],
): Promise<Map<string, UploadResult[]>> {
  if (messageIds.length === 0) return new Map();

  const attachments = await prisma.messageAttachment.findMany({
    where: { messageId: { in: messageIds } },
    orderBy: { createdAt: 'asc' },
  });

  const result = new Map<string, UploadResult[]>();
  for (const a of attachments) {
    const list = result.get(a.messageId) ?? [];
    list.push({
      id: a.id,
      url: a.url,
      publicId: a.publicId,
      filename: a.filename,
      mimeType: a.mimeType,
      size: a.size,
      width: a.width,
      height: a.height,
      duration: a.duration,
    });
    result.set(a.messageId, list);
  }
  return result;
}
