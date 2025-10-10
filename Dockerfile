# --------------------------
# Stage 1: Base image
# --------------------------
FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat curl
WORKDIR /app

# --------------------------
# Stage 2: Dependencies
# --------------------------
FROM base AS deps
WORKDIR /app
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile --prefer-offline
# Ensure node_modules is preserved for the next stage
RUN ls -la  # Debug to verify node_modules exists

# --------------------------
# Stage 3: Builder
# --------------------------
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm install -g pnpm
ARG NODE_ENV
ENV NODE_ENV=$NODE_ENV
RUN pnpm run build

# --------------------------
# Stage 4: Runner (production)
# --------------------------
FROM node:22-alpine AS runner
WORKDIR /app
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1
USER nextjs
CMD ["node", "server.js"]