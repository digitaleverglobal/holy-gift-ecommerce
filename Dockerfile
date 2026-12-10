# # --------------------------
# # Stage 1: Base image
# # --------------------------
# FROM node:22-alpine AS base
# RUN apk add --no-cache libc6-compat curl
# WORKDIR /app

# # --------------------------
# # Stage 2: Dependencies
# # --------------------------
# FROM base AS deps
# WORKDIR /app
# RUN npm install -g pnpm
# COPY package.json pnpm-lock.yaml* ./
# RUN pnpm install --frozen-lockfile --prefer-offline
# RUN ls -la  # Debug to verify node_modules exists

# # --------------------------
# # Stage 3: Builder
# # --------------------------
# FROM base AS builder
# WORKDIR /app
# COPY --from=deps /app/node_modules ./node_modules
# COPY . .
# RUN npm install -g pnpm
# ARG NODE_ENV
# ARG CI
# ARG MONGODB_URI
# ARG JWT_SECRET
# ARG BCRYPT_ROUNDS
# ARG NEXTAUTH_SECRET
# ARG NEXT_PUBLIC_API_URL
# ARG NEXT_PUBLIC_BASE_URL
# ARG NEXT_AUTH_URL
# ARG SUPERADMIN_MAIL
# ARG SUPERADMIN_PASSWORD
# ARG NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
# ARG NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
# ARG CLOUDINARY_API_KEY
# ARG CLOUDINARY_API_SECRET
# ARG SSLCOMMERZ_STORE_ID
# ARG SSLCOMMERZ_STORE_PASSWORD
# ARG SSLCOMMERZ_MODE
# ARG BKASH_GRANT_TOKEN_URL
# ARG BKASH_CREATE_PAYMENT_URL
# ARG BKASH_EXECUTE_PAYMENT_URL
# ARG BKASH_REFUND_TRANSACTION_URL
# ENV NODE_ENV=$NODE_ENV
# ENV CI=$CI
# ENV MONGODB_URI=$MONGODB_URI
# ENV JWT_SECRET=$JWT_SECRET
# ENV BCRYPT_ROUNDS=$BCRYPT_ROUNDS
# ENV NEXTAUTH_SECRET=$NEXTAUTH_SECRET
# ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
# ENV NEXT_PUBLIC_BASE_URL=$NEXT_PUBLIC_BASE_URL
# ENV NEXT_AUTH_URL=$NEXT_AUTH_URL
# ENV SUPERADMIN_MAIL=$SUPERADMIN_MAIL
# ENV SUPERADMIN_PASSWORD=$SUPERADMIN_PASSWORD
# ENV NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=$NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
# ENV NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=$NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
# ENV CLOUDINARY_API_KEY=$CLOUDINARY_API_KEY
# ENV CLOUDINARY_API_SECRET=$CLOUDINARY_API_SECRET
# ENV SSLCOMMERZ_STORE_ID=$SSLCOMMERZ_STORE_ID
# ENV SSLCOMMERZ_STORE_PASSWORD=$SSLCOMMERZ_STORE_PASSWORD
# ENV SSLCOMMERZ_MODE=$SSLCOMMERZ_MODE
# ENV BKASH_GRANT_TOKEN_URL=$BKASH_GRANT_TOKEN_URL
# ENV BKASH_CREATE_PAYMENT_URL=$BKASH_CREATE_PAYMENT_URL
# ENV BKASH_EXECUTE_PAYMENT_URL=$BKASH_EXECUTE_PAYMENT_URL
# ENV BKASH_REFUND_TRANSACTION_URL=$BKASH_REFUND_TRANSACTION_URL
# RUN pnpm run build

# # --------------------------
# # Stage 4: Runner (production)
# # --------------------------
# FROM node:22-alpine AS runner
# WORKDIR /app
# RUN addgroup --system --gid 1001 nodejs
# RUN adduser --system --uid 1001 nextjs
# COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
# COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# COPY --from=builder --chown=nextjs:nodejs /app/public ./public
# EXPOSE 3000
# HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
#   CMD curl -f https://kafelamart.com/api/health || exit 1
# USER nextjs
# CMD ["node", "server.js"]

# # Use official Node image
# FROM node:22-alpine

# # Set working directory
# WORKDIR /app

# # Install pnpm globally
# RUN npm install -g pnpm

# # Copy package files
# COPY package.json pnpm-lock.yaml ./

# # Install dependencies (prod only)
# RUN pnpm install --frozen-lockfile --prod

# # Copy source code
# COPY . .

# #Copy environment variables
# COPY .env ./

# # Build Next.js app
# RUN pnpm build

# # Expose port
# EXPOSE 3000

# # Start app
# CMD ["pnpm", "start"]

# Use official Node image
FROM node:22-alpine

# Set working directory
WORKDIR /app

# Install pnpm globally
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install ONLY production dependencies
RUN pnpm install --frozen-lockfile --prod

# Copy all source code
COPY . .

# Build Next.js app (uses build-time vars only)
RUN pnpm build

# Expose app port
EXPOSE 3000

# Start the app
CMD ["pnpm", "start"]
