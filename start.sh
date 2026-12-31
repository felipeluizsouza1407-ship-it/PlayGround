#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

PORT="${PORT:-3000}"
export PORT

# Package setup is idempotent and deliberately timed as part of startup.
/usr/bin/time -p npm install --no-audit --no-fund

DIST="$PROJECT_DIR/dist"
mkdir -p "$DIST"
# This static project has no framework build. Copy sources into the deployment directory.
/usr/bin/time -p bash -c 'cp index.html styles.css game.js "$1"/' bash "$DIST"

if [[ -n "${OPENCODE_WEB_DIR:-}" ]]; then
  /usr/bin/time -p mkdir -p "$OPENCODE_WEB_DIR"
  printf '{"project":"%s","directory":"%s"}' "$PROJECT_DIR" "$DIST" | /usr/bin/time -p tee "$OPENCODE_WEB_DIR/deployment-output.json" >/dev/null
fi

exec /usr/bin/time -p env STATIC_ROOT="$DIST" node server.mjs
