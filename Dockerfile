# --------------------------
# Stage 1: Base image
# --------------------------
FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat curl
WORKDIR /app

# --------------------------
# Stage 2: Dependencies
# --------------------------
FROM node:22-alpine AS deps
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile

# --------------------------
# Stage 3: Builder
# --------------------------
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm install -g pnpm

# Only non-sensitive build arg
ARG NODE_ENV
ENV NODE_ENV=$NODE_ENV

# Build Next.js app
RUN pnpm run build

# --------------------------
# Stage 4: Runner (production)
# --------------------------
FROM node:22-alpine AS runner
WORKDIR /app
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy standalone build
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# Switch to non-root user
USER nextjs

# Start with env file
CMD ["node", "server.js"]