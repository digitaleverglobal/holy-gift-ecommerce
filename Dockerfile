# --------------------------
# Stage 1: Base image
# --------------------------
FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat curl
WORKDIR /app

# --------------------------
# Stage 2: Dependencies
# --------------------------
FROM base AS deps
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile

# --------------------------
# Stage 3: Builder
# --------------------------
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm install -g pnpm

# Define build-time args
ARG NODE_ENV
ARG MONGODB_URI
ARG JWT_SECRET
ARG NEXTAUTH_SECRET
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_BASE_URL
ARG NEXT_AUTH_URL
ARG SUPERADMIN_MAIL
ARG SUPERADMIN_PASSWORD
ARG NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
ARG NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
ARG CLOUDINARY_API_KEY
ARG CLOUDINARY_API_SECRET
ARG BKASH_GRANT_TOKEN_URL
ARG BKASH_CREATE_PAYMENT_URL
ARG BKASH_EXECUTE_PAYMENT_URL
ARG BKASH_REFUND_TRANSACTION_URL

# Set env vars for Next.js build
ENV NODE_ENV=$NODE_ENV
ENV MONGODB_URI=$MONGODB_URI
ENV JWT_SECRET=$JWT_SECRET
ENV NEXTAUTH_SECRET=$NEXTAUTH_SECRET
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_BASE_URL=$NEXT_PUBLIC_BASE_URL
ENV NEXT_AUTH_URL=$NEXT_AUTH_URL
ENV SUPERADMIN_MAIL=$SUPERADMIN_MAIL
ENV SUPERADMIN_PASSWORD=$SUPERADMIN_PASSWORD
ENV NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=$NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
ENV NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=$NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
ENV CLOUDINARY_API_KEY=$CLOUDINARY_API_KEY
ENV CLOUDINARY_API_SECRET=$CLOUDINARY_API_SECRET
ENV BKASH_GRANT_TOKEN_URL=$BKASH_GRANT_TOKEN_URL
ENV BKASH_CREATE_PAYMENT_URL=$BKASH_CREATE_PAYMENT_URL
ENV BKASH_EXECUTE_PAYMENT_URL=$BKASH_EXECUTE_PAYMENT_URL
ENV BKASH_REFUND_TRANSACTION_URL=$BKASH_REFUND_TRANSACTION_URL

# Build Next.js app
RUN pnpm run build

# --------------------------
# Stage 4: Runner (production)
# --------------------------
FROM node:20-alpine AS runner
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

# Start the app
CMD ["node", "server.js"]