import { prisma } from '../lib/prisma.js';
import type { User, Profile, Prisma } from '@prisma/client';

export type UserWithProfile = User & { profile: Profile | null };

export async function findUserById(id: string): Promise<UserWithProfile | null> {
  return prisma.user.findUnique({ where: { id }, include: { profile: true } });
}

export async function findUserByEmail(email: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { email } });
}

export async function findUserByUsername(username: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { username } });
}

export interface CreateUserInput {
  email: string;
  username: string;
  displayName: string;
  passwordHash?: string;
}

export async function createUser(input: CreateUserInput): Promise<UserWithProfile> {
  return prisma.user.create({
    data: {
      email: input.email,
      username: input.username,
      displayName: input.displayName,
      passwordHash: input.passwordHash,
      profile: { create: {} },
      preferences: { create: {} },
    },
    include: { profile: true },
  });
}

export async function updateUser(id: string, data: Prisma.UserUpdateInput): Promise<UserWithProfile> {
  return prisma.user.update({ where: { id }, data, include: { profile: true } });
}

export async function updateProfile(userId: string, data: Prisma.ProfileUpdateInput): Promise<Profile> {
  return prisma.profile.upsert({
    where: { userId },
    update: data,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    create: { userId, ...(data as any) },
  });
}

export async function findOrCreateOAuthUser(
  provider: string,
  providerId: string,
  data: { email: string; displayName: string; avatarUrl?: string },
): Promise<UserWithProfile> {
  const existing = await prisma.oAuthAccount.findUnique({
    where: { provider_providerId: { provider, providerId } },
    include: { user: { include: { profile: true } } },
  });
  if (existing) return existing.user;

  const existingUser = await prisma.user.findUnique({ where: { email: data.email }, include: { profile: true } });
  if (existingUser) {
    await prisma.oAuthAccount.create({ data: { userId: existingUser.id, provider, providerId } });
    return existingUser;
  }

  const baseUsername = (data.email.split('@')[0] ?? 'user').replace(/[^a-zA-Z0-9_]/g, '');
  const safeUsername = `${baseUsername}_${Date.now().toString(36)}`;

  return prisma.user.create({
    data: {
      email: data.email,
      username: safeUsername,
      displayName: data.displayName,
      isVerified: true,
      profile: { create: { avatarUrl: data.avatarUrl } },
      preferences: { create: {} },
      oauthAccounts: { create: { provider, providerId } },
    },
    include: { profile: true },
  });
}

export async function getTwoFAConfig(userId: string) {
  return prisma.twoFAConfig.findUnique({ where: { userId } });
}

export async function upsertTwoFAConfig(
  userId: string,
  data: { secret: string; isEnabled: boolean; backupCodes: string[] },
) {
  return prisma.twoFAConfig.upsert({
    where: { userId },
    update: data,
    create: { userId, ...data },
  });
}

export async function updateBackupCodes(userId: string, codes: string[]) {
  return prisma.twoFAConfig.update({ where: { userId }, data: { backupCodes: codes } });
}
