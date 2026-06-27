#!/bin/bash
# deploy.sh — Run on Oracle Cloud VM to deploy ChatSphere
set -e

echo "🚀 Starting ChatSphere deployment..."
cd /opt/chatsphere

echo "📦 Pulling latest code..."
git pull origin main

echo "📥 Installing dependencies..."
pnpm install --frozen-lockfile

echo "🔨 Building shared package..."
pnpm --filter @chatsphere/shared build

echo "🔨 Building client..."
pnpm --filter @chatsphere/client build

echo "🐳 Rebuilding Docker images..."
docker compose -f infra/docker-compose.prod.yml build server

echo "🔄 Restarting services..."
docker compose -f infra/docker-compose.prod.yml up -d

echo "⏳ Waiting for server to start..."
sleep 15

echo "🔍 Running health check..."
if curl -sf http://localhost:4000/health > /dev/null; then
  echo "✅ Deployment successful! Server is healthy."
else
  echo "❌ Health check failed! Rolling back..."
  docker compose -f infra/docker-compose.prod.yml down
  git revert HEAD --no-edit
  exit 1
fi
