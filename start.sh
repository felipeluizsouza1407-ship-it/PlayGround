#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILT_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-${RUNNER_TEMP:-/tmp}/omgithub-web}"

cd "$PROJECT_DIR"
/usr/bin/time -p mkdir -p "$BUILT_DIR" "$OPENCODE_WEB_DIR"

# This project is dependency-free static HTML. Keep its deployable files in-project.
/usr/bin/time -p cp "$PROJECT_DIR/index.html" "$BUILT_DIR/index.html"
if [[ -f "$PROJECT_DIR/favicon.svg" ]]; then
  /usr/bin/time -p cp "$PROJECT_DIR/favicon.svg" "$BUILT_DIR/favicon.svg"
fi

/usr/bin/time -p python3 - "$PROJECT_DIR" "$BUILT_DIR" "$OPENCODE_WEB_DIR/deployment-output.json" <<'PY'
import json
import os
import sys

project, built, metadata = map(os.path.abspath, sys.argv[1:])
with open(metadata, "w", encoding="utf-8") as output:
    json.dump({"project": project, "directory": built}, output)
    output.write("\n")
PY

if [[ ! "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
  echo "PORT must be an integer from 1 to 65535 (received: $PORT)." >&2
  exit 1
fi

# No package manifest or build dependencies are needed for this static project.
echo "Serving $BUILT_DIR on 0.0.0.0:$PORT"
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILT_DIR"
