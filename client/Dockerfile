# Multi-stage build for React SPA with nginx

# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /repo
RUN corepack enable

# Copy monorepo configuration
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/ ./server/
COPY client/ ./client/
COPY packages/ ./packages/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Build argument for API URL
ARG VITE_API_BASE_URL=http://localhost:3000
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

# Build the web app
RUN pnpm --filter @app/web build

# Stage 2: Serve with nginx
FROM nginx:alpine AS production

# Copy built files
COPY --from=builder /repo/client/dist /usr/share/nginx/html

# Copy nginx configuration
COPY client/nginx.conf /etc/nginx/conf.d/default.conf

# Expose port
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
