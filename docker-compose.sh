#!/bin/bash
# Load environment variables from .env.local and run docker compose

set -a
source .env.local
set +a

docker compose "$@"
