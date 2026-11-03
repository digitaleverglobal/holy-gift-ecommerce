#!/usr/bin/env bash
# Production deploy, run ON the server by .github/workflows/deploy.yml.
#
# The workflow pipes this file over SSH (`bash -s -- <sha>`) instead of running
# the copy on the server, because this script updates the checkout it would be
# read from.
#
# Same steps as the manual deploy (pull, install, build, pm2 restart) plus:
# deploy one exact commit, stop at the first failure, refuse to overwrite files
# edited on the server, and fail if the site does not answer afterwards.
#
# Required env: APP_DIR, PM2_APPS ("web-name worker-name")
# Optional env: HEALTH_URL (default http://127.0.0.1:3000/api/health)
set -Eeuo pipefail

# Everything runs inside deploy(), called on the last line: bash reads this
# script from stdin, so it must have parsed all of it before any command runs
# (a command reading stdin would otherwise swallow the rest of the script).
deploy() {
SHA="${1:?usage: deploy.sh <commit-sha>}"
: "${APP_DIR:?APP_DIR is not set}"
: "${PM2_APPS:?PM2_APPS is not set}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3000/api/health}"

log() { printf '\n==> %s\n' "$*"; }
trap 'echo "DEPLOY FAILED at line $LINENO. PM2 was not restarted unless the log above says so." >&2' ERR

# Non-interactive SSH does not load nvm, so pnpm/node are not on PATH yet
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
. "$NVM_DIR/nvm.sh"
command -v pnpm >/dev/null || { echo "pnpm not found after loading nvm" >&2; exit 1; }
log "node $(node -v), pnpm $(pnpm -v)"

cd "$APP_DIR"

log "Fetching $SHA"
git fetch --quiet origin
git cat-file -e "${SHA}^{commit}"

# Tracked files edited on the server would be overwritten; stop instead.
# (Untracked files such as env files are never touched.)
if ! git diff --quiet HEAD; then
  echo "Tracked files were changed on the server:" >&2
  git status --short --untracked-files=no >&2
  exit 1
fi

log "Updating main: $(git rev-parse --short HEAD) -> ${SHA:0:8}"
git checkout --quiet main
# Same as `git pull`, but to the approved commit; refuses if main has diverged
git merge --ff-only --quiet "$SHA"

log "Installing dependencies"
pnpm install --frozen-lockfile

log "Building"
# Leaves room for the running site on the same machine
NODE_OPTIONS="--max-old-space-size=3072" pnpm build

log "Restarting: $PM2_APPS"
# shellcheck disable=SC2086
pm2 restart $PM2_APPS --update-env

log "Health check: $HEALTH_URL"
for attempt in $(seq 1 30); do
  if curl --silent --fail --max-time 5 "$HEALTH_URL" >/dev/null; then
    log "Deployed $(git rev-parse --short HEAD) - site is up (attempt $attempt)"
    exit 0
  fi
  sleep 2
done
echo "Site did not answer $HEALTH_URL within 60 s after restart" >&2
pm2 list >&2
exit 1
}

deploy "$@" </dev/null
