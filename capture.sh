#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an output directory outside the project.}"

case "$CAPTURE_DIR" in
  "$PROJECT_DIR"|"$PROJECT_DIR"/*)
    echo "Capture output must be outside the project directory: $CAPTURE_DIR" >&2
    exit 1
    ;;
esac

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
cd "$PROJECT_DIR"
export CAPTURE_STRICT=1
export CAPTURE_READY_SELECTOR="${CAPTURE_READY_SELECTOR:-#hud}"
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
