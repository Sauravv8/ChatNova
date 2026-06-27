import { uploadToCloudinary } from '../lib/cloudinary.js';
import { prisma } from '../lib/prisma.js';
import * as userRepo from '../repositories/userRepository.js';
import type { UpdateProfileInput, ChangePasswordInput } from '@chatsphere/shared';
import { AuthError } from './authService.js';
import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 12;

export interface PublicProfile {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  role: string;
  isVerified: boolean;
  createdAt: Date;
}

function toPublicProfile(
  user: NonNullable<Awaited<ReturnType<typeof userRepo.findUserById>>>,
): PublicProfile {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    bio: user.profile?.bio ?? null,
    avatarUrl: user.profile?.avatarUrl ?? null,
    role: user.role,
    isVerified: user.isVerified,
    createdAt: user.createdAt,
  };
}

export async function getMyProfile(userId: string): Promise<PublicProfile> {
  const user = await userRepo.findUserById(userId);
  if (!user) throw new AuthError('USER_NOT_FOUND', 'User not found', 404);
  return toPublicProfile(user);
}

export async function updateMyProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<PublicProfile> {
  // Check username uniqueness if changing
  if (input.username) {
    const existing = await userRepo.findUserByUsername(input.username);
    if (existing && existing.id !== userId) {
      throw new AuthError('USERNAME_TAKEN', 'This username is already taken');
    }
  }

  // Update user row (displayName, username)
  if (input.displayName ?? input.username) {
    await userRepo.updateUser(userId, {
      ...(input.displayName ? { displayName: input.displayName } : {}),
      ...(input.username ? { username: input.username } : {}),
    });
  }

  // Update profile row (bio)
  if (input.bio !== undefined) {
    await userRepo.updateProfile(userId, { bio: input.bio });
  }

  const user = await userRepo.findUserById(userId);
  if (!user) throw new AuthError('USER_NOT_FOUND', 'User not found', 404);
  return toPublicProfile(user);
}

export async function changePassword(
  userId: string,
  input: ChangePasswordInput,
): Promise<void> {
  const user = await userRepo.findUserById(userId);
  if (!user || !user.passwordHash) {
    throw new AuthError('NO_PASSWORD', 'No password set (OAuth account)', 400);
  }

  const valid = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!valid) throw new AuthError('INVALID_PASSWORD', 'Current password is incorrect', 400);

  const newHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
  await userRepo.updateUser(userId, { passwordHash: newHash });
}

export async function uploadAvatar(
  userId: string,
  fileBuffer: Buffer,
  _mimeType: string,
): Promise<{ avatarUrl: string }> {
  const { url, publicId } = await uploadToCloudinary(fileBuffer, {
    folder: 'chatsphere/avatars',
    publicId: `avatar_${userId}`,
    resourceType: 'image',
  });

  await userRepo.updateProfile(userId, { avatarUrl: url });
  return { avatarUrl: url };
}

export async function getUserById(targetUserId: string): Promise<PublicProfile> {
  const user = await userRepo.findUserById(targetUserId);
  if (!user) throw new AuthError('USER_NOT_FOUND', 'User not found', 404);
  return toPublicProfile(user);
}

export async function searchUsers(
  requesterId: string,
  query: string,
): Promise<Pick<PublicProfile, 'id' | 'username' | 'displayName' | 'avatarUrl'>[]> {
  const users = await prisma.user.findMany({
    where: {
      id: { not: requesterId },
      isBanned: false,
      OR: [
        { username: { contains: query, mode: 'insensitive' } },
        { displayName: { contains: query, mode: 'insensitive' } },
      ],
    },
    select: { id: true, username: true, displayName: true, profile: { select: { avatarUrl: true } } },
    take: 20,
  });
  return users.map((u) => ({
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    avatarUrl: u.profile?.avatarUrl ?? null,
  }));
}
