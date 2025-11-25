# Docker Deployment Guide

## Prerequisites

- Docker Desktop installed
- pnpm installed globally
- `.env.local` file with all required environment variables

## Quick Start

### Option 1: Using Symlink (Recommended - Simplest)

```powershell
# Windows PowerShell (Run as Administrator)
New-Item -ItemType SymbolicLink -Path ".env" -Target ".env.local"

# Then run normally
docker-compose up -d --build
```

```bash
# Linux/WSL/Mac
ln -s .env.local .env

# Then run normally
docker compose up -d --build
```

### Option 2: Load Environment Variables Manually

**PowerShell (Windows):**

```powershell
# Load environment variables from .env.local
Get-Content .env.local | ForEach-Object {
    if ($_ -match '^([^#][^=]+)=(.*)$') {
        [Environment]::SetEnvironmentVariable($matches[1], $matches[2], 'Process')
    }
}

# Build and start the container
docker-compose up -d --build
```

**Bash (Linux/WSL/Mac):**

```bash
# Make the helper script executable (first time only)
chmod +x docker-compose.sh

# Build and start the container
./docker-compose.sh up -d --build

# Or load variables inline
set -a && source .env.local && set +a && docker compose up -d --build
```

### Option 3: Rename .env.local to .env

```powershell
# Copy .env.local to .env (Windows)
Copy-Item .env.local .env
docker-compose up -d --build
```

```bash
# Copy .env.local to .env (Linux/WSL/Mac)
cp .env.local .env
docker compose up -d --build
```

### 2. Stop the Container

```powershell
docker-compose down
```

### 3. View Logs

```powershell
# View logs
docker-compose logs -f app

# View specific number of lines
docker-compose logs --tail=100 app
```

## Manual Docker Commands

### Build Image

```powershell
docker build -t holy-gift-ecommerce:latest .
```

### Run Container

```powershell
docker run -p 3000:3000 --env-file .env.local holy-gift-ecommerce:latest
```

## Environment Variables

All environment variables from `.env.local` are automatically loaded:

- **Database**: `MONGODB_URI`
- **Authentication**: `JWT_SECRET`, `NEXTAUTH_SECRET`, `BCRYPT_ROUNDS`
- **Next.js**: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_BASE_URL`
- **Cloudinary**: Cloud storage credentials
- **Payment Gateways**: SSL Commerz, bKash credentials

## Health Check

The application includes a health check endpoint:

```powershell
curl http://localhost:3000/api/health
```

## Troubleshooting

### Container won't start

```powershell
# Check logs
docker-compose logs app

# Rebuild without cache
docker-compose build --no-cache
docker-compose up
```

### Environment variables not working

Docker Compose only reads `.env` by default, not `.env.local`. Use one of these solutions:

```powershell
# Solution 1: Create symlink (requires admin PowerShell)
New-Item -ItemType SymbolicLink -Path ".env" -Target ".env.local"

# Solution 2: Copy the file
Copy-Item .env.local .env

# Solution 3: Load variables before running docker compose
Get-Content .env.local | ForEach-Object {
    if ($_ -match '^([^#][^=]+)=(.*)$') {
        [Environment]::SetEnvironmentVariable($matches[1], $matches[2], 'Process')
    }
}

# Verify .env.local exists
ls .env.local

# Check if variables are loaded (after creating .env symlink/copy)
docker-compose config
```

### Port already in use

```powershell
# Stop all containers
docker-compose down

# Or change port in docker-compose.yml
# ports:
#   - "3001:3000"
```

## Production Deployment

For production deployment:

1. Update `NEXT_PUBLIC_BASE_URL` in `.env.local`
2. Update `NEXT_PUBLIC_API_URL` to match your domain
3. Change `NODE_ENV=production`
4. Use strong secrets for `JWT_SECRET` and `NEXTAUTH_SECRET`

## Development Tips

- The Dockerfile uses multi-stage builds for optimization
- pnpm is used for faster dependency installation
- Next.js standalone output is enabled for smaller image size
- Health checks ensure the container is running properly
