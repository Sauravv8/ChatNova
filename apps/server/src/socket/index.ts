import { Server as SocketIOServer } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import type { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { redis } from '../lib/redis.js';
import { prisma } from '../lib/prisma.js';
import { logger } from '../lib/logger.js';
import { activeWebSocketConnections } from '../lib/metrics.js';
import type { JwtPayload } from '../middlewares/auth.js';
import { CLIENT_EVENTS, SERVER_EVENTS } from '@chatsphere/shared';
import { registerMessageHandlers } from './handlers/messageHandler.js';

// ─── Socket data shape ────────────────────────────────────────────────────────
declare module 'socket.io' {
  interface SocketData {
    user: JwtPayload;
    displayName: string;
  }
}

export function createSocketServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env['CLIENT_URL'] ?? 'http://localhost:5173',
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingTimeout: 20000,
    pingInterval: 25000,
  });

  // ── Redis Adapter ─────────────────────────────────────────────────────────
  const pubClient = redis.duplicate();
  const subClient = redis.duplicate();
  io.adapter(createAdapter(pubClient, subClient));

  // ── JWT Auth on Handshake ─────────────────────────────────────────────────
  io.use((socket, next) => {
    const token =
      (socket.handshake.auth as Record<string, string>)['token'] ??
      socket.handshake.headers.authorization?.replace('Bearer ', '');

    if (!token) { next(new Error('Authentication token required')); return; }

    const secret = process.env['JWT_ACCESS_SECRET'];
    if (!secret) { next(new Error('Server configuration error')); return; }

    try {
      const payload = jwt.verify(token, secret) as JwtPayload;
      socket.data.user = payload;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  // ── Connection ────────────────────────────────────────────────────────────
  io.on('connection', async (socket) => {
    const { userId } = socket.data.user;
    logger.info('Socket connected', { socketId: socket.id, userId });
    activeWebSocketConnections.inc();

    // Fetch displayName for typing events (single lightweight query)
    try {
      const u = await prisma.user.findUnique({ where: { id: userId }, select: { displayName: true } });
      socket.data.displayName = u?.displayName ?? 'Unknown';
    } catch {
      socket.data.displayName = 'Unknown';
    }

    // Join personal notification room
    void socket.join(`user:${userId}`);

    // ── Room Events ───────────────────────────────────────────────────────
    socket.on(CLIENT_EVENTS.JOIN_ROOM, (conversationId: string) => {
      void socket.join(`room:${conversationId}`);
      logger.debug('Socket joined room', { socketId: socket.id, conversationId });
    });

    socket.on(CLIENT_EVENTS.LEAVE_ROOM, (conversationId: string) => {
      void socket.leave(`room:${conversationId}`);
    });

    // ── Typing Events ─────────────────────────────────────────────────────
    socket.on(CLIENT_EVENTS.TYPING, (conversationId: string) => {
      socket.to(`room:${conversationId}`).emit(SERVER_EVENTS.USER_TYPING, {
        conversationId,
        userId,
        displayName: socket.data.displayName,
      });
    });

    socket.on(CLIENT_EVENTS.STOP_TYPING, (conversationId: string) => {
      socket.to(`room:${conversationId}`).emit(SERVER_EVENTS.USER_STOPPED_TYPING, {
        conversationId,
        userId,
      });
    });

    // ── Message Events ────────────────────────────────────────────────────
    registerMessageHandlers(io, socket);

    // ── Disconnect ────────────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      logger.info('Socket disconnected', { socketId: socket.id, userId, reason });
      activeWebSocketConnections.dec();
      io.emit(SERVER_EVENTS.USER_OFFLINE, { userId, lastSeen: new Date().toISOString() });
    });

    socket.on('error', (err) => {
      logger.error('Socket error', { socketId: socket.id, userId, error: err.message });
    });
  });

  return io;
}
