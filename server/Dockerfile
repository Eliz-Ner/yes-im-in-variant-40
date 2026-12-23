# Multi-stage build for monorepo with pnpm

# Stage 1: Builder
FROM node:26-alpine AS builder
WORKDIR /repo

# Install OpenSSL for Prisma
# hadolint ignore=DL3018
RUN apk add --no-cache openssl \
    && corepack enable

# Copy monorepo configuration
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/ ./server/
COPY client/ ./client/
COPY packages/ ./packages/

# Install all dependencies (including dev dependencies for build),
# generate Prisma client (типы нужны для сборки), затем собрать сервер
RUN pnpm install --frozen-lockfile \
    && pnpm --filter @app/server prisma:generate \
    && pnpm --filter @app/server build

# Stage 2: Production
FROM node:26-alpine AS production
WORKDIR /repo

# Install OpenSSL for Prisma and curl for healthchecks
# hadolint ignore=DL3018
RUN apk add --no-cache openssl curl \
    && corepack enable

ENV NODE_ENV=production

# Copy entire monorepo structure from builder
COPY --from=builder /repo /repo

# Copy entrypoint script
COPY server/docker-entrypoint.sh /usr/local/bin/
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh \
    && chmod +x /usr/local/bin/docker-entrypoint.sh

# Set working directory to server app
WORKDIR /repo/server

# Expose port
EXPOSE 3000

# Use entrypoint for migrations + start
ENTRYPOINT ["docker-entrypoint.sh"]
