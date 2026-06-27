import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── Mocks ────────────────────────────────────────────────────────────────────
vi.mock('../lib/prisma.js', () => ({ prisma: {} }));
vi.mock('../lib/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));
vi.mock('../lib/crypto.js', () => ({
  encryptMessage: vi.fn((text: string) => ({ ciphertext: `enc:${text}`, iv: 'iv123', tag: 'tag123' })),
  decryptMessage: vi.fn((p: { ciphertext: string }) => p.ciphertext.replace('enc:', '')),
}));

const mockMsg = {
  id: 'msg-1',
  conversationId: 'conv-1',
  senderId: 'user-1',
  content: 'Hello!',
  type: 'TEXT',
  replyToId: null,
  isEdited: false,
  editedAt: null,
  deletedAt: null,
  deliveredAt: null,
  readAt: null,
  createdAt: new Date('2024-01-01T00:00:00Z'),
  sender: { id: 'user-1', displayName: 'Alice', avatarUrl: null },
};

vi.mock('../repositories/messageRepository.js', () => ({
  createMessage: vi.fn(async () => mockMsg),
  findMessageById: vi.fn(async (id: string) => (id === 'msg-1' ? mockMsg : null)),
  getMessagePage: vi.fn(async () => ({ messages: [mockMsg], nextCursor: null })),
  softDeleteMessage: vi.fn(async (id: string, userId: string) =>
    id === 'msg-1' && userId === 'user-1' ? { ...mockMsg, deletedAt: new Date(), content: null } : null,
  ),
  editMessage: vi.fn(async (id: string, userId: string, content: string) =>
    id === 'msg-1' && userId === 'user-1' ? { ...mockMsg, content, isEdited: true } : null,
  ),
  markMessageDelivered: vi.fn(async () => {}),
  markMessageRead: vi.fn(async () => {}),
}));

vi.mock('../repositories/conversationRepository.js', () => ({
  isMember: vi.fn(async (convId: string, userId: string) => convId === 'conv-1' && userId === 'user-1'),
  updateLastMessage: vi.fn(async () => {}),
  updateLastReadAt: vi.fn(async () => {}),
}));

import * as messageService from '../services/messageService.js';

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('messageService — sendMessage', () => {
  it('should create and return a message for a valid member', async () => {
    const result = await messageService.sendMessage('user-1', {
      conversationId: 'conv-1',
      content: 'Hello!',
      type: 'TEXT',
    });
    expect(result.id).toBe('msg-1');
    expect(result.senderId).toBe('user-1');
  });

  it('should throw NOT_MEMBER if user is not a conversation member', async () => {
    await expect(
      messageService.sendMessage('user-99', { conversationId: 'conv-1', content: 'Hi', type: 'TEXT' }),
    ).rejects.toMatchObject({ code: 'NOT_MEMBER', status: 403 });
  });

  it('should throw EMPTY_MESSAGE if content is empty and no attachment', async () => {
    await expect(
      messageService.sendMessage('user-1', { conversationId: 'conv-1', content: '', type: 'TEXT' }),
    ).rejects.toMatchObject({ code: 'EMPTY_MESSAGE', status: 400 });
  });
});

describe('messageService — editMessage', () => {
  it('should edit a message owned by the user', async () => {
    const result = await messageService.editMessage('user-1', 'msg-1', 'Updated!');
    expect(result.isEdited).toBe(true);
  });

  it('should throw MESSAGE_NOT_FOUND when message not owned by user', async () => {
    await expect(messageService.editMessage('user-99', 'msg-1', 'x')).rejects.toMatchObject({
      code: 'MESSAGE_NOT_FOUND',
    });
  });
});

describe('messageService — deleteMessage', () => {
  it('should soft-delete a message owned by the user', async () => {
    const result = await messageService.deleteMessage('user-1', 'msg-1');
    expect(result.deletedAt).toBeTruthy();
    expect(result.content).toBeNull();
  });

  it('should throw MESSAGE_NOT_FOUND when not owned', async () => {
    await expect(messageService.deleteMessage('user-99', 'msg-1')).rejects.toMatchObject({
      code: 'MESSAGE_NOT_FOUND',
    });
  });
});

describe('messageService — getMessages', () => {
  it('should return paginated messages for a member', async () => {
    const result = await messageService.getMessages('user-1', 'conv-1');
    expect(result.messages).toHaveLength(1);
    expect(result.nextCursor).toBeNull();
  });

  it('should throw NOT_MEMBER for non-member', async () => {
    await expect(messageService.getMessages('user-99', 'conv-1')).rejects.toMatchObject({
      code: 'NOT_MEMBER',
    });
  });
});

describe('messageService — markRead / markDelivered', () => {
  it('should mark a message as read without throwing', async () => {
    await expect(messageService.markRead('user-1', 'conv-1', 'msg-1')).resolves.toBeUndefined();
  });

  it('should mark a message as delivered without throwing', async () => {
    await expect(messageService.markDelivered('msg-1')).resolves.toBeUndefined();
  });
});
