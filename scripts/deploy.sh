#!/usr/bin/env bash
# Production deploy, run ON the server by .github/workflows/deploy.yml.
#
# The workflow pipes this file over SSH (`bash -s -- <sha>`) instead of running
# the copy on the server, because this script updates the checkout it would be
# read from.
#
# Steps: update the checkout to one exact commit, install, save a copy of the
# live build (.next-prev), build in place, restart PM2, check the site. If the
# build fails or the site is unhealthy after the restart, the saved build and
# the previous commit are put back and PM2 is restarted on them.
#
# Builds run in place in .next: Next.js writes its build folder name into the
# compiled pages, so a build made in another folder cannot be renamed to .next.
#
# Required env: APP_DIR, PM2_APPS ("web-name worker-name")
# Optional env: HEALTH_URL (default http://127.0.0.1:3000/api/health)
#               HOME_URL   (default http://127.0.0.1:3000/)
set -Eeuo pipefail

# Everything runs inside deploy(), called on the last line: bash reads this
# script from stdin, so it must have parsed all of it before any command runs
# (a command reading stdin would otherwise swallow the rest of the script).
deploy() {
SHA="${1:?usage: deploy.sh <commit-sha>}"
: "${APP_DIR:?APP_DIR is not set}"
: "${PM2_APPS:?PM2_APPS is not set}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3000/api/health}"
HOME_URL="${HOME_URL:-http://127.0.0.1:3000/}"
PREV_DIR=.next-prev

log() { printf '\n==> %s\n' "$*"; }

# Where a failure leaves things, so the ERR trap knows what to undo:
#   start   - nothing changed yet
#   source  - checkout/node_modules updated, .next untouched
#   build   - .next being rebuilt (live site may misbehave until restored)
#   live    - new build running
STAGE=start
PREV_SHA=""

restore_build() {
  log "Restoring the previous build from $PREV_DIR"
  rm -rf .next-failed
  [ -d .next ] && mv .next .next-failed
  mv "$PREV_DIR" .next
  # Keep the build cache for the next attempt
  [ -d .next-failed/cache ] && mv .next-failed/cache .next/cache
}

restore_source() {
  log "Restoring code to $PREV_SHA"
  git reset --hard --quiet "$PREV_SHA"
  pnpm install --frozen-lockfile
}

on_error() {
  local line=$1
  trap - ERR
  set +e
  echo "DEPLOY FAILED at line $line (stage: $STAGE)" >&2
  case "$STAGE" in
    source)
      restore_source
      echo "The live build was not touched." >&2
      ;;
    build|live)
      restore_build
      restore_source
      # shellcheck disable=SC2086
      pm2 restart $PM2_APPS --update-env
      echo "Rolled back to $PREV_SHA. The failed build is in .next-failed for inspection." >&2
      ;;
  esac
  exit 1
}
trap 'on_error $LINENO' ERR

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

git checkout --quiet main
PREV_SHA=$(git rev-parse HEAD)
log "Updating main: ${PREV_SHA:0:8} -> ${SHA:0:8}"
STAGE=source
# Same as `git pull`, but to the approved commit; refuses if main has diverged
git merge --ff-only --quiet "$SHA"

log "Installing dependencies"
pnpm install --frozen-lockfile

if [ -f .next/BUILD_ID ]; then
  log "Saving the live build to $PREV_DIR (without the build cache)"
  rm -rf "$PREV_DIR" .next-failed .next-build
  mkdir "$PREV_DIR"
  tar -C .next --exclude=./cache -cf - . | tar -C "$PREV_DIR" -xf -
  STAGE=build
else
  # Nothing to roll back to; a failed build leaves the code restored only
  log "No existing build in .next; skipping the backup"
fi

log "Building"
# 3 GB heap leaves room for the running site on the same machine
NODE_OPTIONS="--max-old-space-size=3072" pnpm build
[ -f .next/BUILD_ID ] || { echo "Build produced no .next/BUILD_ID" >&2; false; }
echo "$SHA" > .next/DEPLOYED_SHA
[ "$STAGE" = build ] && STAGE=live

log "Restarting: $PM2_APPS"
# shellcheck disable=SC2086
pm2 restart $PM2_APPS --update-env

log "Health check: $HEALTH_URL and $HOME_URL"
for attempt in $(seq 1 30); do
  if curl --silent --fail --max-time 5 -o /dev/null "$HEALTH_URL" \
    && curl --silent --fail --max-time 15 -o /dev/null "$HOME_URL"; then
    log "Deployed $(git rev-parse --short HEAD) - site is up (attempt $attempt). Previous build kept in $PREV_DIR."
    STAGE=done
    return 0
  fi
  sleep 2
done
echo "Site did not answer within 60 s after restart" >&2
pm2 list >&2
false
}

deploy "$@" </dev/null
