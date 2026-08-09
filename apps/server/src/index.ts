import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import passport from 'passport';
import { createSocketServer } from './socket/index.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { generalRateLimit } from './middlewares/rateLimit.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import usersRouter from './routes/users.js';
import conversationsRouter from './routes/conversations.js';
import messagesRouter from './routes/messages.js';
import groupsRouter from './routes/groups.js';
import uploadRouter from './routes/upload.js';
import moderationRouter from './routes/moderation.js';

const app = express();
const httpServer = http.createServer(app);

// ── Security Headers ─────────────────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com', 'https://media.giphy.com', 'https://media0.giphy.com', 'https://media1.giphy.com', 'https://media2.giphy.com', 'https://media3.giphy.com', 'https://media4.giphy.com'],
        mediaSrc: ["'self'", 'https://res.cloudinary.com', 'blob:'],
        connectSrc: ["'self'", 'wss:', 'https:', 'blob:'],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: 'same-origin' },
  }),
);

// ── CORS ─────────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env['CLIENT_URL'] ?? 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// ── Body parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// ── HTTP Request Logging ──────────────────────────────────────────────────────
app.use(
  morgan('combined', {
    stream: { write: (msg: string) => logger.http(msg.trim()) },
    skip: (_req, res) => res.statusCode < 400 && process.env['NODE_ENV'] === 'production',
  }),
);

// ── General Rate Limiting ────────────────────────────────────────────────────
app.use('/api', generalRateLimit);

// ── Passport (session:false — JWT only) ──────────────────────────────────────
app.use(passport.initialize());

// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/conversations', conversationsRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/groups', groupsRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/moderation', moderationRouter);

// ── 404 + Error Handlers ─────────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

// ── Socket.IO ────────────────────────────────────────────────────────────────
const io = createSocketServer(httpServer);
export { io };

// ── Graceful Shutdown ────────────────────────────────────────────────────────
async function shutdown(): Promise<void> {
  logger.info('Shutting down gracefully...');
  httpServer.close(async () => {
    await prisma.$disconnect();
    logger.info('Server shut down cleanly');
    process.exit(0);
  });
}

process.on('SIGTERM', () => void shutdown());
process.on('SIGINT', () => void shutdown());

// ── Start ────────────────────────────────────────────────────────────────────
const PORT = parseInt(process.env['PORT'] ?? '4000', 10);

httpServer.listen(PORT, () => {
  logger.info(`ChatSphere server running`, {
    port: PORT,
    env: process.env['NODE_ENV'] ?? 'development',
    url: `http://localhost:${PORT}`,
  });
});
