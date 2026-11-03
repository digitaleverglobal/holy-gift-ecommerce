#!/usr/bin/env bash
# Production deploy, run ON the server by .github/workflows/deploy.yml.
#
# The workflow pipes this file over SSH (`bash -s -- <sha>`) instead of running
# the copy on the server, because this script updates the checkout it would be
# read from.
#
# Steps: update the checkout to one exact commit, install, build into
# .next-build (NOT the live .next), check the build, swap it in, restart PM2,
# check the site. The live site keeps running its current build until the swap,
# so a failed install/build never touches it. If the site is unhealthy after
# the restart, the previous build (.next-prev) and commit are put back.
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
BUILD_DIR=.next-build
PREV_DIR=.next-prev

log() { printf '\n==> %s\n' "$*"; }

# Where a failure leaves things, so the ERR trap knows what to undo:
#   start   - nothing changed yet
#   source  - checkout/node_modules updated, live site still on its old build
#   swapped - new build is live
STAGE=start
PREV_SHA=""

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
      rm -rf "$BUILD_DIR"
      restore_source
      echo "Live site was not touched; it is still running the previous build." >&2
      ;;
    swapped)
      echo "Rolling back to the previous build" >&2
      rm -rf .next-failed
      mv .next .next-failed
      mv "$PREV_DIR" .next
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

log "Building into $BUILD_DIR (the live site keeps running .next)"
rm -rf "$BUILD_DIR"
# Reuse the build cache so the side-folder build is not a cold build
if [ -d .next/cache ]; then
  mkdir -p "$BUILD_DIR"
  cp -a .next/cache "$BUILD_DIR/cache"
fi
# 3 GB heap leaves room for the running site on the same machine
NEXT_DIST_DIR="$BUILD_DIR" NODE_OPTIONS="--max-old-space-size=3072" pnpm build

[ -f "$BUILD_DIR/BUILD_ID" ] || { echo "Build produced no $BUILD_DIR/BUILD_ID" >&2; false; }
# The build is renamed to .next below; files the server reads at runtime must
# not have the side-folder name baked in. (Trace and standalone-only files
# are expected to mention it and are not used by `next start`.)
BAKED=$(grep -rlF "$BUILD_DIR" "$BUILD_DIR" --include='*.js' --include='*.json' \
  --exclude='*.nft.json' --exclude='required-server-files.json' \
  --exclude-dir=cache 2>/dev/null | head -5 || true)
if [ -n "$BAKED" ]; then
  echo "Build output refers to $BUILD_DIR and cannot be renamed to .next:" >&2
  echo "$BAKED" >&2
  false
fi
echo "$SHA" > "$BUILD_DIR/DEPLOYED_SHA"

log "Swapping in the new build"
rm -rf "$PREV_DIR" .next-failed
[ -d .next ] && mv .next "$PREV_DIR"
mv "$BUILD_DIR" .next
STAGE=swapped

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
