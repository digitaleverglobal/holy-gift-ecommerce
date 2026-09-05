# Redis setup on a DigitalOcean Droplet

This guide installs Redis Open Source directly on an Ubuntu DigitalOcean
Droplet. It is suitable when the Node.js/Next.js application runs directly on
the same Droplet, commonly under PM2.

## What Redis does in this project

MongoDB stores notification history and read/unread state. Redis provides the
temporary Pub/Sub channel that distributes new events immediately. SSE carries
those events from the application server to each browser.

Redis Pub/Sub is intentionally not the permanent store. If Redis restarts,
administrators can still recover missed notifications from MongoDB.

## 1. Connect to the Droplet

From a terminal:

```bash
ssh root@YOUR_DROPLET_IP
```

Alternatively, use:

```text
DigitalOcean → Droplets → your Droplet → Access → Launch Droplet Console
```

Use a sudo-enabled non-root user when one is available.

## 2. Identify how the application runs

Check PM2:

```bash
pm2 list
```

Check Docker:

```bash
docker ps
```

Continue with this guide when the Next.js application appears in PM2 or runs
directly on the host. If the application runs in Docker, read the Docker section
before configuring `REDIS_URL` because `127.0.0.1` inside a container refers to
that container, not the Droplet host.

## 3. Install Redis

Refresh Ubuntu's package index and install Redis:

```bash
sudo apt update
sudo apt install -y redis-server
```

Enable Redis at boot and start it now:

```bash
sudo systemctl enable --now redis-server
```

Check the service:

```bash
sudo systemctl status redis-server
```

Press `q` to exit the status screen.

## 4. Verify Redis

```bash
redis-cli ping
```

Expected response:

```text
PONG
```

Check which interface is listening on port 6379:

```bash
sudo ss -ltnp | grep 6379
```

For an application on the same Droplet, the desired address is:

```text
127.0.0.1:6379
```

Redis must not listen publicly on `0.0.0.0:6379`.

## 5. Secure Redis for same-Droplet access

Open the configuration:

```bash
sudo nano /etc/redis/redis.conf
```

Confirm these settings exist and are not commented out:

```text
bind 127.0.0.1 ::1
protected-mode yes
```

Save and exit nano:

1. Press `Ctrl + O`.
2. Press `Enter`.
3. Press `Ctrl + X`.

Restart Redis after changing its configuration:

```bash
sudo systemctl restart redis-server
```

Verify again:

```bash
redis-cli ping
sudo ss -ltnp | grep 6379
```

Do not add port 6379 to UFW or the DigitalOcean Cloud Firewall. A localhost-only
Redis instance does not need to accept internet traffic.

## 6. Configure the application

Go to the deployed project directory:

```bash
cd /path/to/holy-gift-ecommerce
```

Find the environment files without displaying their secrets:

```bash
ls -la .env*
```

Back up the active environment file before editing it:

```bash
cp .env.local .env.local.backup
```

Open it:

```bash
nano .env.local
```

Add:

```env
REDIS_URL=redis://127.0.0.1:6379
```

Do not use `NEXT_PUBLIC_REDIS_URL`. A variable beginning with `NEXT_PUBLIC_`
can be included in browser code, while a Redis connection URL is a server-only
setting.

Save with `Ctrl + O`, confirm with `Enter`, and exit with `Ctrl + X`.

## 7. Restart a PM2 application

Restart the relevant PM2 process so it receives the environment change:

```bash
pm2 restart YOUR_APP_NAME --update-env
```

If the process name is unknown, find it with:

```bash
pm2 list
```

Restarting every process is possible but less precise:

```bash
pm2 restart all --update-env
```

Check recent output:

```bash
pm2 logs YOUR_APP_NAME --lines 100
```

Exit the live log screen with `Ctrl + C`. Do not print or paste the contents of
the environment file into logs or support messages.

## 8. Test the notification flow

1. Keep the admin dashboard open in one browser.
2. Open `/employee-registration` in another browser or private window.
3. Submit a request with a unique email address.
4. Confirm that the topbar notification badge updates immediately.
5. Click the notification and confirm it opens the employee-request page.
6. Keep that page open and submit another request; the table should refresh
   automatically.

If live delivery fails, refresh the admin page. If the notification then
appears, MongoDB persistence works and the issue is specifically Redis or SSE.

## 9. Useful Redis commands

Check service state:

```bash
sudo systemctl is-active redis-server
```

Start, stop, or restart Redis:

```bash
sudo systemctl start redis-server
sudo systemctl stop redis-server
sudo systemctl restart redis-server
```

View recent Redis logs:

```bash
sudo journalctl -u redis-server -n 100 --no-pager
```

View Redis information:

```bash
redis-cli INFO server
redis-cli INFO memory
redis-cli INFO clients
```

Open the interactive client:

```bash
redis-cli
```

Useful commands inside it:

```text
PING
INFO
PUBSUB CHANNELS
QUIT
```

Avoid destructive commands such as `FLUSHALL` and `FLUSHDB` on production
systems.

## 10. Updating Redis

Install available Ubuntu security and package updates:

```bash
sudo apt update
sudo apt upgrade
```

Restart Redis if its package was updated:

```bash
sudo systemctl restart redis-server
```

Because Pub/Sub events are temporary and notifications are persisted in
MongoDB, a brief Redis restart does not delete notification history.

## 11. Troubleshooting

### `redis-cli ping` returns connection refused

Check the service:

```bash
sudo systemctl status redis-server
sudo journalctl -u redis-server -n 100 --no-pager
```

Then restart it:

```bash
sudo systemctl restart redis-server
```

### Application says `REDIS_URL is not configured`

The environment variable was added to the wrong file or the process has not
been restarted. Confirm only the variable name, without printing its value:

```bash
grep -q '^REDIS_URL=' .env.local && echo configured || echo missing
```

Restart PM2 with `--update-env` afterward.

### Application reports `ECONNREFUSED 127.0.0.1:6379`

Redis is stopped or listening on a different address:

```bash
sudo systemctl is-active redis-server
sudo ss -ltnp | grep 6379
```

### Redis works, but notifications are not live

Check the application logs and browser developer tools. The browser should have
an open request to:

```text
/api/admin/notifications/stream
```

Its response content type should be:

```text
text/event-stream
```

Also verify that the logged-in role has `EMPLOYEE_REQUEST_VIEW` permission.

### Notifications work after refresh but not immediately

This means MongoDB persistence is working but Redis Pub/Sub or SSE delivery is
not. Check Redis, application logs, reverse-proxy buffering, and the browser's
SSE request.

## 12. Nginx considerations for SSE

The SSE endpoint already sends `X-Accel-Buffering: no`. If Nginx still buffers
the stream, add a location configuration appropriate to the application:

```nginx
location /api/admin/notifications/stream {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 3600s;
}
```

Validate and reload Nginx after editing its configuration:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

Do not replace an existing Nginx configuration blindly. Merge only the needed
location settings into the correct server block.

## 13. Docker deployments

If Next.js runs inside Docker, this URL is usually wrong from inside the
container:

```env
REDIS_URL=redis://127.0.0.1:6379
```

The clean Docker approach is to run Redis as a Compose service on the same
private Docker network:

```yaml
services:
  app:
    # Existing application configuration
    environment:
      REDIS_URL: redis://redis:6379
    depends_on:
      - redis

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: ["redis-server", "--appendonly", "yes"]
    volumes:
      - redis-data:/data
    expose:
      - "6379"

volumes:
  redis-data:
```

Notice that Redis uses `expose`, not a public `ports: 6379:6379` mapping. The
application connects using the Compose service name `redis`.

The exact Compose file should be merged with the existing deployment rather
than copied over it.

## 14. Local development

Redis is optional locally because the notification broker has a single-process
fallback. To test real Redis Pub/Sub on Windows with Docker Desktop:

```powershell
docker run --name holy-gift-redis -p 6379:6379 -d redis:7-alpine
docker exec holy-gift-redis redis-cli ping
```

Add to local `.env.local`:

```env
REDIS_URL=redis://127.0.0.1:6379
```

Restart the development server:

```powershell
npm run dev
```

Stop or restart the local container when needed:

```powershell
docker stop holy-gift-redis
docker start holy-gift-redis
```

## Production limitations

Running Redis on the same Droplet is inexpensive and appropriate for a modest
notification workload, but it has limitations:

- The application and Redis share CPU and memory.
- A Droplet failure affects both services.
- Backups, monitoring, upgrades, and failover are your responsibility.
- Multiple application Droplets need a Redis endpoint reachable through a
  private network, with authentication and preferably TLS.

When the application grows to multiple servers or requires high availability,
move to a managed Redis-compatible provider or Redis Cloud. The application
only needs an updated `REDIS_URL`; its notification code does not need to be
rewritten.
