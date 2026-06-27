# ChatSphere

> Production-ready real-time chat platform — 10,000+ messages/day, fully free-tier infrastructure.

[![CI](https://github.com/YOUR_GITHUB/chatsphere/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_GITHUB/chatsphere/actions)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## Features

- 💬 Real-time 1-to-1 and group messaging (Socket.IO + Redis adapter)
- 🔐 JWT auth + Google OAuth + TOTP 2FA with backup codes
- 🔒 AES-256-GCM message encryption at rest
- 🎨 WhatsApp-style UI with light / dark / AMOLED dark themes
- 📱 Progressive Web App (PWA) — installable on Android & iOS
- 📎 Media uploads via Cloudinary (images, video, audio, GIFs)
- 🎙️ Voice notes with waveform visualizer
- 😄 Emoji reactions on messages
- 🔔 Web Push notifications + email notifications
- 🔍 Full-text message search
- 👑 Admin dashboard with user management and analytics
- 📊 Prometheus + Grafana monitoring

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite 6, Zustand, TanStack Query |
| Styling | CSS Variables (WhatsApp design system) |
| Real-time | Socket.IO 4.7 + Redis adapter |
| Backend | Node.js 22 LTS, Express 5, TypeScript |
| ORM | Prisma 5 (PostgreSQL) |
| Validation | Zod (every endpoint) |
| Database | Supabase PostgreSQL (free tier) |
| Cache | Upstash Redis (free tier) |
| Media | Cloudinary (25 GB free) |
| Hosting | Oracle Cloud Always Free A1 VM |
| Monitoring | Prometheus + Grafana + Sentry |

## Project Structure

```
chatsphere/
├── apps/client/          # React 19 + Vite frontend
├── apps/server/          # Express 5 + Socket.IO backend
│   └── prisma/           # Database schema (single source of truth)
├── packages/shared/      # Zod schemas + TypeScript types (shared)
├── infra/                # Docker Compose, Nginx, deploy scripts
└── docs/                 # Architecture, benchmarks, deployment guide
```

## Getting Started

### Prerequisites
- Node.js 20+ and pnpm 10+
- Docker Desktop (for local Postgres + Redis)

### 1. Clone & Install
```bash
git clone https://github.com/YOUR_GITHUB/chatsphere.git
cd chatsphere
pnpm install
```

### 2. Environment Setup
```bash
cp .env.example .env
# Fill in your Supabase, Upstash, Cloudinary credentials
```

### 3. Start local infrastructure
```bash
docker compose -f infra/docker-compose.yml up -d
```

### 4. Run database migrations
```bash
cd apps/server
pnpm prisma migrate dev
```

### 5. Start development servers
```bash
pnpm dev  # Starts client (5173) + server (4000) in parallel
```

## Architecture Decisions

| Decision | Rationale |
|----------|-----------|
| Cursor-based pagination | Prevents gaps/duplicates on high-volume message streams |
| Redis for presence | O(1) lookups, no DB load for online status |
| AES-256-GCM encryption | Content confidentiality even if DB is compromised |
| Socket JWT on handshake | No unauthenticated socket connections ever |
| Zod on every endpoint | Runtime type safety, not just TypeScript |
| Cloudinary for media | CDN + transformation for free, no binary storage in Postgres |

## Performance Targets

| Metric | Target |
|--------|--------|
| Concurrent WebSocket connections | 2,000+ |
| Messages per day | 10,000+ |
| Message delivery latency | < 80ms avg |
| REST P95 latency | < 200ms |
| Redis cache hit rate | > 90% |
| Mobile FCP | < 1.5s |
| Lighthouse score | 90+ Performance, PWA, A11y |

## Development Phases

- ✅ **Phase 0** — Monorepo, CI/CD, Docker, scaffolding
- 🔲 **Phase 1** — Authentication, profiles, 2FA
- 🔲 **Phase 2** — Core 1-to-1 messaging engine
- 🔲 **Phase 3** — Groups, PWA, theme engine, reactions
- 🔲 **Phase 4** — Media uploads, voice notes, security hardening
- 🔲 **Phase 5** — Notifications, presence, full-text search
- 🔲 **Phase 6** — Admin dashboard, analytics
- 🔲 **Phase 7** — Docker + Oracle Cloud deployment
- 🔲 **Phase 8** — Monitoring, load testing, docs

## License

MIT
