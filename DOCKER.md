# Local Redis with Docker Compose

Docker Compose is used only for Redis. The Next.js application and integration worker run directly through pnpm.

## Start Redis

```bash
docker compose up -d
```

Redis is exposed at `127.0.0.1:6379`. Persistence is enabled through the `redis_data` volume, and the server uses the `noeviction` policy required by BullMQ.

Add these values to `.env.local`:

```dotenv
REDIS_URL=redis://127.0.0.1:6379/0
```

BullMQ and disposable application cache keys use this connection. Keys are automatically namespaced using the current `NODE_ENV`.

## Check Redis

```bash
docker compose ps
docker compose exec redis redis-cli ping
docker compose logs -f redis
```

The ping command should return `PONG`.

## Run the application

With Redis running, start the web application and integration worker in separate terminals:

```bash
pnpm dev
```

```bash
pnpm worker:integrations
```

## Stop Redis

```bash
docker compose down
```

This keeps the `redis_data` volume. To remove the local Redis data deliberately, run `docker compose down --volumes`.
